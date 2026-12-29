// Superstructure: hangar, funnels, front of the bridge block, mast, platforms. Outlines measured from the first model; edges rounded, openings and fittings added.
'use strict';
const{V,T,circle,rrect,pt}=require('./kernel.js');
module.exports=(K,H)=>{
 const sym=L=>L.concat(L.slice().reverse().map(p=>[p[0],-p[1]])),ring=(y,L)=>sym(L).map(p=>[p[0],y,p[1]]),R3=.035;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 // =========== small fittings, all built on a frame that stands on the plating
 const F={};H.F=F;
 // weathertight door, about 0.8 x 1.8 m clear, with coaming, seal, hinges, dogs and a handle
 F.door=(w=.76,h=1.75,o={})=>{const n=o.name||'doors';K.part(n,'hull_grey');K.plate(rrect(w+.14,h+.14,.2,5),0,.05,.012,{holes:[rrect(w,h,.15,5)]});K.part(n,'rubber_black');K.face(rrect(w,h,.15,5).map(p=>[p[0],p[1],.004]));K.part(n,'panel_grey');K.plate(rrect(w-.03,h-.03,.14,5),.004,.036,.008);K.plate(rrect(w-.22,h-.24,.07,3),.034,.046,.006);
  K.part(n,'steel',{fine:1});for(const v of[-.33,.33])K.cyl([w/2+.03,v*h-.07,.045],[w/2+.03,v*h+.07,.045],.016,8);for(const[u,v]of[[-1,-.36],[-1,0],[-1,.36],[1,0]]){K.at(T.move(u*(w/2-.06),v*h,.036),()=>{K.cyl([0,0,0],[0,0,.03],.02,10);K.box(Math.min(0,-u*-.0)-.012,.012,-.075,.0,.016,.03,.004)})}
  K.tube([[-w/2+.16,-.02,.04],[-w/2+.16,-.02,.09],[-w/2+.16,.2,.09],[-w/2+.16,.2,.04]],.009,6,{bend:.03})};
 // vertical ladder standing off the plating
 F.ladder=(h,o={})=>{const w=.36,z=.15;K.part('ladders','panel_grey',{fine:1});for(const s of[-1,1]){K.rod([s*w/2,0,z],[s*w/2,h,z],.018,8);for(let y=.2;y<h;y+=1.4)K.rod([s*w/2,y,0],[s*w/2,y,z],.012,6)}for(let y=.15;y<h-.02;y+=.3)K.rod([-w/2,y,z],[w/2,y,z],.011,6)};
 // ladder on a wall that changes its slope: the rails follow the plating at the heights Y. o: a point before the wall, d: direction towards it. Both sides of the ship
 F.wallLadder=(o,d,Y,on)=>{const S=V.nrm(V.cross([0,1,0],d)),W=Y.map(y=>K.hit([o[0],y,o[2]],d,on).p),at=(y,u,z)=>{let i=0;while(i<Y.length-2&&Y[i+1]<y)i++;return V.add(V.lerp(W[i],W[i+1],(y-Y[i])/(Y[i+1]-Y[i])),V.add(V.mul(S,u),V.mul(d,-z)))},a=Y[0],b=Y[Y.length-1];
  K.both(()=>{K.part('ladders','panel_grey',{fine:1});for(const s of[-.18,.18]){K.tube(Y.map(y=>at(y,s,.15)),.018,8);for(let y=a+.2;y<b;y+=1.27)K.rod(at(y,s,0),at(y,s,.15),.012,6)}for(let y=a+.15;y<b-.02;y+=.3)K.rod(at(y,-.18,.15),at(y,.18,.15),.011,6)})};
 // cable conduit: bundle of pipes with clamps
 F.conduit=(h,n=3,o={})=>{K.part('conduits','hull_grey',{fine:1});for(let i=0;i<n;i++){const u=(i-(n-1)/2)*.055;K.tube([[u,0,.0],[u,.06,.035],[u,h-.06,.035],[u,h,0]],.017+.006*((i*7)%3)/2,6,{bend:.03})}for(let y=.35;y<h-.1;y+=.75)K.box(-(n*.055)/2-.03,n*.055/2+.03,y-.02,y+.02,0,.062,.006)};
 F.jbox=(w=.24,h=.3,d=.12)=>{K.part('conduits','panel_grey',{fine:1});K.box(-w/2,w/2,-h/2,h/2,.0,d,.012,2);K.box(-w/2+.015,w/2-.015,-h/2+.015,h/2-.015,d-.004,d+.008,.004);K.part('conduits','steel',{fine:1});for(const a of[-1,1])for(const b of[-1,1])K.cyl([a*(w/2-.03),b*(h/2-.03),d+.006],[a*(w/2-.03),b*(h/2-.03),d+.014],.009,6);K.part('conduits','rubber_black',{fine:1});K.cyl([-w*.2,-h/2-.03,d*.5],[-w*.2,-h/2,d*.5],.016,8);K.cyl([w*.2,-h/2-.03,d*.5],[w*.2,-h/2,d*.5],.016,8)};
 // small louvred ventilation opening with hood
 F.vent=(w=.5,h=.5)=>{K.part('vents','hull_grey');K.plate(rrect(w+.1,h+.1,.03,2),0,.05,.008,{holes:[rrect(w,h,.015,2)]});K.part('vents','louvre_dark');K.face(rrect(w,h,.015,2).map(p=>[p[0],p[1],.003]));K.part('vents','panel_grey',{fine:1});const n=Math.max(3,Math.round(h/.075));for(let i=0;i<n;i++){const v=-h/2+(i+.5)*h/n;K.at(T.move(0,v,.028),()=>K.at(T.rx(-.7),()=>K.box(-w/2,w/2,-.03,.03,-.004,.004,.003)))}};
 // flush access panel with screws
 F.panel=(w,h)=>{K.part('panels','hull_grey');K.plate(rrect(w,h,.05,3),-.004,.012,.005);K.part('panels','steel',{fine:1});const nx=Math.max(2,Math.round(w/.3)),ny=Math.max(2,Math.round(h/.3));for(let i=0;i<nx;i++)for(const s of[-1,1])K.cyl([-w/2+.05+(w-.1)*i/(nx-1),s*(h/2-.045),.01],[-w/2+.05+(w-.1)*i/(nx-1),s*(h/2-.045),.017],.011,6);for(let i=1;i<ny-1;i++)for(const s of[-1,1])K.cyl([s*(w/2-.045),-h/2+.05+(h-.1)*i/(ny-1),.01],[s*(w/2-.045),-h/2+.05+(h-.1)*i/(ny-1),.017],.011,6)};
 F.handrail=(w,z=.07)=>{K.part('ladders','panel_grey',{fine:1});K.tube([[-w/2,0,0],[-w/2,0,z],[w/2,0,z],[w/2,0,0]],.014,6,{bend:.04})};
 F.eye=()=>{K.part('panels','weapon_grey',{fine:1});K.box(-.05,.05,-.05,.05,0,.012,.004);K.tube(circle(.035,10).map(p=>[p[0],0,.045+p[1]]),.009,6,{closed:1})};
 F.mushroom=(r=.22,h=.45)=>{K.part('vents','hull_grey');K.lathe([[r*.62,0],[r*.62,h*.62],[r*.6,h*.64]],16,[0,0,0],[0,0,1]);K.lathe([[r*.55,h*.6],[r,h*.6],[r*1.02,h*.66],[r*.92,h*.86],[r*.5,h*.97],[0,h]],20,[0,0,0],[0,0,1]);K.lathe([[r*.85,0],[r*.85,.02],[r*.6,.03]],16,[0,0,0],[0,0,1])};
 // guard rail along points on a deck: stanchions, top rail and two lower wires
 F.rail=(P,o={})=>{const h=o.h||1.05,cl=!!o.closed,m=o.mat||'panel_grey';K.part('railings',m,{fine:1});const L=cl?P.concat([P[0]]):P,at=(p,y)=>[p[0],p[1]+y,p[2]];const top=L.map(p=>at(p,h));if(cl)top.pop();K.tube(top,.019,8,{bend:.06,closed:false});if(cl)K.rod(at(P[P.length-1],h),at(P[0],h),.019,8);
  for(const k of[.35,.68])for(let i=0;i+1<L.length;i++)K.rod(at(L[i],h*k),at(L[i+1],h*k),.0085,5);
  for(let i=0;i+1<L.length;i++){const d=V.sub(L[i+1],L[i]),l=V.len(d),n=Math.max(1,Math.round(l/(o.step||1.25)));for(let k=0;k<n+(i+2==L.length&&!cl?1:0);k++){const p=V.add(L[i],V.mul(d,k/n));K.rod(p,at(p,h),.0165,8,{open:1});K.lathe([[.045,0],[.045,.012],[.02,.02]],8,p,[0,1,0])}}};
 // flat bar along an edge, standing up: keeps water and tools on the platform
 F.coam=(P,h=.09,o={})=>{K.part(o.name||'coamings','hull_grey');K.sweep(P,[[0,0],[0,h],[-.012,h],[-.012,0]],!!o.closed)};

 // =========== hangar
 K.part('hangar','hull_grey',{big:1});K.loft([[-31.14,4.9,3.54],[-14,4.9,3.54],[-14,4.9,-3.54],[-31.14,4.9,-3.54]],[[-30.84,11.44,2.985],[-15.31,11.44,2.885],[-15.31,11.44,-2.885],[-30.84,11.44,-2.985]],R3,2,{noTop:1,noBottom:1});
 const par=[[-30.84,2.985],[-15.31,2.885]],inn=[[-30.72,2.86],[-15.45,2.765]];
 // parapet: rounded top and inner side, roof plate below
 {const A=ring(11.44,par),B=ring(11.44,inn);K.part('hangar','hull_grey',{big:1});for(let i=0;i<4;i++){const j=(i+1)%4;const mid=k=>V.add(V.lerp(A[k],B[k],.5),[0,.045,0]);K.face([A[i],A[j],V.add(V.lerp(A[j],B[j],.2),[0,.035,0]),V.add(V.lerp(A[i],B[i],.2),[0,.035,0])]);K.face([V.add(V.lerp(A[i],B[i],.2),[0,.035,0]),V.add(V.lerp(A[j],B[j],.2),[0,.035,0]),V.add(V.lerp(A[j],B[j],.8),[0,.035,0]),V.add(V.lerp(A[i],B[i],.8),[0,.035,0])]);K.face([V.add(V.lerp(A[i],B[i],.8),[0,.035,0]),V.add(V.lerp(A[j],B[j],.8),[0,.035,0]),B[j],B[i]]);K.face([B[i],B[j],[B[j][0],10.9,B[j][2]],[B[i][0],10.9,B[i][2]]])}
  K.part('hangar','deck_grey',{big:1});K.face(ring(10.93,[[-30.75,2.88],[-15.42,2.79]]))}
 // housings on the roof: ventilation with louvres on top
 for(const[x0,x1,z0,z1,y]of[[-17.29,-15.7,-2.44,-.94,11.68],[-17.34,-16.04,1.34,2.44,11.59]]){K.part('hangar','hull_grey',{big:1});K.box(x0,x1,10.9,y,z0,z1,.03,2,{noBottom:1});const w=x1-x0-.24,h=z1-z0-.24;K.at(T.frame([(x0+x1)/2,y,(z0+z1)/2],[1,0,0],[0,0,-1],[0,1,0]),()=>F.vent(w,h))}
 // door wings beside the hangar
 K.both(()=>{K.part('hangar','hull_grey',{big:1});K.loft([[-31.09,4.93,6.40],[-30.6,4.93,6.40],[-30.6,4.93,3.2],[-31.09,4.93,3.2]],[[-31.09,8.95,5.70],[-30.6,8.95,5.70],[-30.6,8.95,3.2],[-31.09,8.95,3.2]],R3,2,{noBottom:1})});
 K.stick([-34,6.06,4.58],[1,0,0],()=>F.door(.78,1.8),{both:1,on:['hangar']});
 // roller door: slats, guides, housing for the roll above it, safety stripe is paint and therefore left out
 K.part('hangar_door','hull_grey');K.box(-31.42,-31.05,9.66,10.0,-2.95,2.95,.04,2);K.both(()=>{K.box(-31.36,-31.02,4.98,9.7,2.66,2.88,.02,2);K.part('hangar_door','rubber_black');K.box(-31.3,-31.16,4.98,9.7,2.6,2.67,.01);K.part('hangar_door','hull_grey')});
 {const n=30,y0=5.03,y1=9.68,h=(y1-y0)/n;K.part('hangar_door','panel_grey');for(let i=0;i<n;i++){const y=y0+i*h,x=-31.17;K.sweep([[x,y,-2.64],[x,y,2.64]],[[-.03,h],[.0,h],[.02,h*.9],[.032,h*.55],[.02,h*.14],[0,.0]].map(p=>[p[0]+.02,p[1]]))}K.part('hangar_door','rubber_black');K.box(-31.24,-31.12,4.985,5.05,-2.64,2.64,.012)}
 // landing control window above the door, with a small dark room behind it
 K.part('hangar_door','hull_grey');K.at(T.frame([-30.925,10.27,1.9],[0,0,1],[0,1,0],[-1,0,0]),()=>{const w=1.36,h=.5;K.plate(rrect(w+.14,h+.14,.09,4),-.02,.07,.012,{holes:[rrect(w,h,.06,4)]});K.part('hangar_door','rubber_black');K.plate(rrect(w+.02,h+.02,.07,4),.03,.05,.005,{holes:[rrect(w-.03,h-.03,.05,4)]});K.part('windows','glass_dark');K.face(rrect(w,h,.06,4).map(p=>[p[0],p[1],.034]))});
 // domes either side of the door on brackets
 K.both(()=>{K.part('hangar_domes','panel_grey');K.box(-31.7,-30.95,10.02,10.12,2.28,2.9,.015,2);K.solid([[-31.6,10.02,2.56],[-31.6,10.02,2.6],[-30.95,10.02,2.6],[-30.95,10.02,2.56],[-30.95,9.55,2.6],[-30.95,9.55,2.56]],[[0,1,2,3],[1,4,2],[0,3,5],[0,5,4,1]],.004,1);K.part('hangar_domes','radome_white');K.lathe([[.25,10.12],[.27,10.14],[.33,10.3],[.335,10.58],[.31,10.74],[.24,10.87],[.13,10.94],[0,10.965]],28,[-31.54,0,2.59],[0,1,0]);K.part('hangar_domes','steel',{fine:1});K.lathe([[.29,10.11],[.29,10.135],[.25,10.14]],24,[-31.54,0,2.59],[0,1,0])});
 // ladders, conduits, doors and vents on the hangar sides
 K.both(()=>{});K.stick([-27.4,8.1,9],[0,0,-1],()=>F.ladder(3.3),{both:1,on:['hangar']});K.stick([-24.6,9.0,9],[0,0,-1],()=>F.vent(.7,.5),{both:1,on:['hangar']});K.stick([-18.6,9.05,9],[0,0,-1],()=>F.door(.76,1.75),{both:1,on:['hangar']});K.stick([-22,8.35,9],[0,0,-1],()=>F.conduit(2.4,4),{both:1,on:['hangar']});K.stick([-21.3,9.4,9],[0,0,-1],()=>F.jbox(.36,.46,.16),{both:1,on:['hangar']});K.stick([-29.4,9.2,9],[0,0,-1],()=>F.panel(.9,.7),{both:1,on:['hangar']});
 K.stick([-10,9.05,1.6],[-1,0,0],()=>F.door(.76,1.75),{on:['hangar']});K.stick([-10,9.6,-1.9],[-1,0,0],()=>F.vent(.8,.8),{on:['hangar']});K.stick([-10,8.4,.55],[-1,0,0],()=>F.conduit(2.4,3),{on:['hangar']});
 F.rail(ring(11.475,[[-30.78,2.92],[-26.9,2.9]]).slice(0,2).reverse().concat([[-30.78,11.475,-2.92],[-26.9,11.475,-2.9]]).map(p=>p),{h:.55});
 // =========== aft pedestal with the electro-optical director
 K.part('aft_mast','hull_grey',{big:1});K.loft([[-25.26,10.85,1.75],[-18.98,10.85,1.75],[-18.98,10.85,-1.75],[-25.26,10.85,-1.75]],[[-24.26,13.5,1.15],[-20.77,13.5,1.15],[-20.77,13.5,-1.15],[-24.26,13.5,-1.15]],R3,2,{noBottom:1});
 K.tower([[[-24.31,13.45,1.17],[-20.73,13.45,1.17],[-20.73,13.45,-1.17],[-24.31,13.45,-1.17]],[[-24.71,13.66,1.25],[-20.68,13.66,1.25],[-20.68,13.66,-1.25],[-24.71,13.66,-1.25]],[[-24.71,13.7,1.25],[-20.68,13.7,1.25],[-20.68,13.7,-1.25],[-24.71,13.7,-1.25]]],.012,2);
 // steps up the side of the pedestal, as in the picture
 for(let i=0;i<10;i++){const t=(i+.4)/10,y=11.05+2.35*t,x=-19.75-1.75*t;K.stick([x,y,5],[0,0,-1],()=>{K.part('ladders','panel_grey',{fine:1});K.tube([[-.2,0,0],[-.2,0,.12],[.2,0,.12],[.2,0,0]],.014,6,{bend:.04})},{both:1,on:['aft_mast']})}
 K.stick([-30,12.2,0],[1,0,0],()=>F.door(.7,1.6),{on:['aft_mast']});K.stick([-22.8,11.9,5],[0,0,-1],()=>F.vent(.6,.45),{both:1,on:['aft_mast']});K.stick([-23.9,11,5],[0,0,-1],()=>F.conduit(2.2,3),{both:1,on:['aft_mast']});
 F.rail([[-20.75,13.7,1.2],[-24.64,13.7,1.2],[-24.64,13.7,-1.2],[-20.75,13.7,-1.2]],{h:.95});
 // =========== funnels
 K.both(()=>{K.part('funnels','hull_grey',{big:1});const L=(a,b,c,d)=>[a,b,c,d];K.tower([[[-5.33,7.87,5.51],[1.15,7.87,5.51],[.15,7.87,2.34],[-5.33,7.87,2.34]],[[-5.28,8.92,5.82],[.65,8.92,5.82],[-.25,8.92,2.41],[-5.23,8.92,2.41]],[[-4.29,13.6,4.96],[-1.65,13.6,4.96],[-1.79,13.6,2.94],[-4.18,13.6,2.94]]],.045,3,{noBottom:1,noTop:1});
  // top: rim, sunken floor, two uptakes with bird screens and rain lips
  const O=[[-4.29,13.6,4.96],[-1.65,13.6,4.96],[-1.79,13.6,2.94],[-4.18,13.6,2.94]],I=[[-4.19,13.6,4.86],[-1.75,13.6,4.86],[-1.88,13.6,3.04],[-4.09,13.6,3.04]];K.part('funnels','hull_grey');for(let i=0;i<4;i++){const j=(i+1)%4;K.face([O[i],O[j],V.add(I[j],[0,.012,0]),V.add(I[i],[0,.012,0])]);K.face([V.add(I[i],[0,.012,0]),V.add(I[j],[0,.012,0]),[I[j][0],13.38,I[j][2]],[I[i][0],13.38,I[i][2]]])}K.part('funnels','metal_dark');K.face(I.map(p=>[p[0],13.38,p[2]]));
  for(const x of[-3.49,-2.44]){K.part('funnels','metal_dark');K.lathe([[.41,13.38],[.41,13.84],[.43,13.86],[.43,13.9],[.4,13.915],[.37,13.9],[.365,13.42],[0,13.42]],32,[x,0,3.97],[0,1,0]);K.part('funnels','steel',{fine:1});for(let k=-3;k<=3;k++){const c=k*.1,l=Math.sqrt(.36*.36-c*c);K.rod([x+c,13.86,3.97-l],[x+c,13.86,3.97+l],.008,5,{open:1});K.rod([x-l,13.866,3.97+c],[x+l,13.866,3.97+c],.008,5,{open:1})}K.lathe([[.44,13.6],[.455,13.6],[.455,13.64],[.44,13.64]],28,[x,0,3.97],[0,1,0])}
 });
 K.stick([-2.76,9.17,0],[0,0,1],()=>F.vent(2.3,1.15),{both:1,on:['funnels']});K.stick([-2.76,10.68,0],[0,0,1],()=>F.vent(1.9,1.1),{both:1,on:['funnels']});
 K.stick([-9,8.98,4.5],[1,0,0],()=>F.door(.76,1.75),{both:1,on:['funnels']});F.wallLadder([-9,0,3.3],[1,0,0],[8.02,8.9,8.94,13.5],['funnels']);K.stick([5,8.4,4.6],[-1,0,0],()=>F.conduit(3.6,3),{both:1,on:['funnels']});K.stick([5,9.0,3.7],[-1,0,0],()=>F.panel(.8,1.1),{both:1,on:['funnels']});K.stick([-2.6,10.4,9],[0,0,-1],()=>F.panel(1.1,.9),{both:1,on:['funnels']});
 // low house between the funnels
 K.part('funnels','hull_grey',{big:1});K.loft([[-4.13,7.87,1.9],[-.94,7.87,1.9],[-.94,7.87,-1.9],[-4.13,7.87,-1.9]],[[-3.94,10.06,1.7],[-1.25,10.06,1.7],[-1.25,10.06,-1.7],[-3.94,10.06,-1.7]],R3,2,{noBottom:1});
 K.stick([-9,9.0,0],[1,0,0],()=>F.vent(2.7,1.3),{on:['funnels']});K.stick([5,8.95,.9],[-1,0,0],()=>F.door(.74,1.7),{on:['funnels']});K.stick([5,9.0,-.7],[-1,0,0],()=>F.vent(.9,.7),{on:['funnels']});K.stick([-2.6,14,-.9],[0,-1,0],()=>F.mushroom(.24,.42));K.stick([-2.6,14,.9],[0,-1,0],()=>F.mushroom(.24,.42));
 // =========== sloping front of the bridge block, seen from the bow
 const quad=(a,b,c,d)=>K.face([a,b,c,d]);
 K.part('bridge_front','hull_grey',{big:1});
 {const P=[],F1=[];const add=(x,y,z)=>{P.push([x,y,z]);return P.length-1};const S={a:add(16.39,11.12,5.39),b:add(18.88,10.4,5.53),c:add(16.81,11.9,4.5),d:add(18.96,11.9,2.45),e:add(22.47,8.96,5.8),f:add(15.79,11.9,4.5),g:add(16.39,6.97,5.29),h:add(22.47,6.97,5.3)},n0=P.length,M={};for(const k in S)M[k]=add(P[S[k]][0],P[S[k]][1],-P[S[k]][2]);
  const s=L=>{F1.push(L.map(k=>S[k]));F1.push(L.map(k=>M[k]).reverse())};s(['a','b','c']);s(['b','d','c']);s(['b','e','d']);s(['a','c','f']);s(['a','g','b']);s(['g','h','b']);s(['h','e','b']);F1.push([S.e,M.e,M.d,S.d]);K.solid(P,F1,.04,2)}
 {const P=[],F1=[],S={},M={};const D={a:[22.3,8.92,5.8],e:[22.47,8.95,5.8],b:[28.55,6.32,6.2],c:[30.09,5.1,4.83],d:[26.66,8.92,2.74],f:[28.55,5.1,5.6]};for(const k in D){S[k]=P.length;P.push(D[k])}for(const k in D){M[k]=P.length;P.push([D[k][0],D[k][1],-D[k][2]])}const s=L=>{F1.push(L.map(k=>S[k]));F1.push(L.map(k=>M[k]).reverse())};s(['e','b','d']);s(['b','c','d']);s(['b','f','c']);F1.push([S.c,M.c,M.d,S.d]);F1.push([S.d,M.d,M.e,S.e]);K.solid(P,F1,.04,2)}
 // foot of the front: angle bar on the deck
 K.part('bridge_front','hull_grey');K.sweep([[30.1,5.18,-4.85],[30.1,5.18,4.85]],[[0,0],[.0,.09],[.012,.09],[.012,.012],[.09,.012],[.09,0]]);
 // step ladders on the two slopes, as in the picture
 K.stick([21.0,16,1.9],[0,-1,0],()=>{K.part('ladders','panel_grey',{fine:1});for(const s of[-1,1]){K.box(s*.19-.012,s*.19+.012,-1.15,1.15,.0,.07,.004)}for(let v=-1.05;v<1.1;v+=.3)K.box(-.19,.19,v-.012,v+.012,.045,.069,.004)},{on:['bridge_front'],fwd:[-1,0,0]});
 K.stick([28.5,14,3.1],[0,-1,0],()=>{K.part('ladders','panel_grey',{fine:1});for(const s of[-1,1])K.box(s*.19-.012,s*.19+.012,-1.35,1.35,.0,.07,.004);for(let v=-1.2;v<1.3;v+=.3)K.box(-.19,.19,v-.012,v+.012,.045,.069,.004)},{on:['bridge_front'],fwd:[-1,0,0]});
 // =========== platform of the 30 mm gun
 {const lo=[[21.57,5.68],[22.77,5.43],[26.61,2.09]],hi=[[21.57,5.84],[22.52,5.84],[27.5,2.34]];K.part('gun_platform','hull_grey',{big:1});K.tower([ring(8.5,lo),ring(9.05,hi),ring(9.09,hi)],.02,2,{noTop:1});const e=ring(9.09,hi),i=ring(9.09,[[21.7,5.68],[22.46,5.68],[27.36,2.26]]);for(let k=0;k<6;k++){if(k==5)continue;const j=k+1;K.face([e[k],e[j],V.add(i[j],[0,.012,0]),V.add(i[k],[0,.012,0])])}K.part('gun_platform','deck_grey',{big:1});K.face(ring(9.102,[[21.7,5.68],[22.46,5.68],[27.36,2.26]]));F.coam(ring(9.09,[[21.7,5.74],[22.49,5.74],[27.42,2.3]]),.1);
  // brackets below the overhang
  for(const z of[-3.6,-1.2,1.2,3.6]){const x1=Math.abs(z)<2?26.3:24.9;K.part('gun_platform','hull_grey');K.solid([[21.9,8.52,z-.012],[x1,8.52,z-.012],[x1-.1,8.42,z-.012],[24.6-(Math.abs(z)>2?1:0),7.9,z-.012],[21.9,8.52,z+.012],[x1,8.52,z+.012],[x1-.1,8.42,z+.012],[24.6-(Math.abs(z)>2?1:0),7.9,z+.012]],[[0,3,2,1].reverse().reverse(),[4,5,6,7],[1,2,6,5],[2,3,7,6],[3,0,4,7]],.003,1)}}
 // =========== house in front of the mast
 K.part('deckhouse','hull_grey',{big:1});K.loft(ring(13.6,[[8.62,2.74],[14.3,2.74],[16.44,1.15]]),ring(16.34,[[9.12,1.75],[12.8,1.75],[14.05,.94]]),R3,2,{noBottom:1});K.part('deckhouse','deck_grey',{big:1});K.face(ring(16.352,[[9.2,1.68],[12.78,1.68],[13.98,.9]]));
 K.stick([20,14.5,0],[-1,0,0],()=>F.panel(1.1,.8),{on:['deckhouse']});K.stick([12.2,14.6,9],[0,0,-1],()=>F.door(.72,1.6),{both:1,on:['deckhouse']});K.stick([10.2,14.75,9],[0,0,-1],()=>F.vent(.8,.6),{both:1,on:['deckhouse']});K.stick([13.5,13.85,9],[0,0,-1],()=>F.conduit(2.2,4),{both:1,on:['deckhouse']});K.stick([11.2,14.9,9],[0,0,-1],()=>F.jbox(.3,.38,.14),{both:1,on:['deckhouse']});K.stick([13.0,13.8,9],[0,0,-1],()=>F.ladder(2.6),{on:['deckhouse']});
 F.rail(ring(16.352,[[9.3,1.6],[11.6,1.6]]).slice(0,2).reverse(),{h:.95});F.rail(ring(16.352,[[9.3,1.6],[11.6,1.6]]).slice(2),{h:.95});
 // =========== mast
 K.part('main_mast','hull_grey',{big:1});const mr=(y,a,b,c,d)=>ring(y,[a,b,c,d]);
 K.tower([mr(10.7,[5.98,1.47],[6.42,2.09],[9.91,2.09],[11.21,.88]),mr(13.65,[6.53,1.29],[6.97,1.84],[9.91,1.84],[11.21,.78]),mr(16.34,[6.08,1.13],[6.53,1.61],[9.66,1.61],[10.96,.68]),mr(17.79,[5.78,1.04],[6.22,1.5],[8.82,1.5],[10.12,.63]),mr(19.9,[5.14,.965],[5.6,1.395],[7.76,1.395],[9.06,.577])],.04,2,{noBottom:1,noTop:1});
 const plat=(lo,hi,y0,y1,y2)=>{K.part('main_mast','hull_grey',{big:1});K.tower([ring(y0,lo),ring(y1,hi),ring(y2,hi)],.018,2,{noTop:1});K.part('main_mast','deck_grey',{big:1});K.face(ring(y2-.004,hi))};
 plat([[3.46,.26],[5.64,2.19],[8.25,2.19],[10.31,.35]],[[2.84,.3],[5.39,2.54],[8.42,2.54],[10.81,.41]],19.6,19.98,20.05);
 plat([[5.08,.27],[6.28,2.23],[8.08,2.23],[9.37,.35]],[[4.74,.31],[6.13,2.59],[8.22,2.59],[9.71,.41]],17.64,17.93,18.02);
 K.part('main_mast','hull_grey',{big:1});K.solid([[8.72,17.66,.5],[11.8,17.89,.32],[11.8,17.89,-.32],[8.72,17.66,-.5],[8.72,18.02,.6],[11.8,18.02,.36],[11.8,18.02,-.36],[8.72,18.02,-.6]],[[0,1,5,4],[1,2,6,5],[2,3,7,6],[4,5,6,7],[3,2,1,0]],.018,2);
 K.solid([[3.54,18.11,.3],[6.22,17.84,.5],[6.22,17.84,-.5],[3.54,18.11,-.3],[3.54,18.23,.34],[6.22,18.23,.6],[6.22,18.23,-.6],[3.54,18.23,-.34]],[[0,1,5,4],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]],.018,2);
 K.both(()=>{K.part('main_mast','hull_grey',{big:1});K.solid([[6.4,15.49,1.2],[9.2,15.49,1.2],[8.62,15.66,2.54],[6.92,15.66,2.54],[6.4,15.79,1.2],[9.2,15.79,1.2],[8.62,15.79,2.54],[6.92,15.79,2.54]],[[3,2,6,7],[2,1,5,6],[0,3,7,4],[7,6,5,4],[0,1,2,3]],.018,2);
  // gussets below the platforms
  K.part('main_mast','hull_grey');for(const[x,y,z0,z1,h]of[[6.6,19.7,1.35,2.1,.7],[7.6,19.7,1.35,2.1,.7],[6.9,17.72,1.45,2.1,.6],[7.8,17.72,1.45,2.1,.6],[7.2,15.55,1.55,2.3,.55],[8.4,15.55,1.55,2.3,.55]])K.solid([[x-.01,y,z0],[x+.01,y,z0],[x+.01,y-h,z0],[x-.01,y-h,z0],[x-.01,y,z1],[x+.01,y,z1]],[[1,5,2],[4,0,3],[3,2,5,4]],.003,1)});
 // guard rails on the platforms, ladder up the back, cable trunks
 K.both(()=>{F.rail([[2.98,20.05,.3],[5.42,20.05,2.44],[8.38,20.05,2.44],[10.68,20.05,.42]],{h:.95,step:1.05});F.rail([[4.86,18.02,.36],[6.17,18.02,2.5],[8.17,18.02,2.5],[9.58,18.02,.46]],{h:.9,step:1});F.rail([[6.5,15.79,1.5],[6.95,15.79,2.48],[8.58,15.79,2.48],[9.05,15.79,1.5]],{h:.9,step:.8})});
 for(const[y,h]of[[11.0,2.6],[13.75,2.5],[16.45,1.15],[18.35,1.35]])K.stick([1,y,.0],[1,0,0],()=>F.ladder(h),{on:['main_mast']});
 for(const[y,h]of[[13.85,2.35],[16.5,1.1],[18.3,1.2]])K.stick([7.3,y,9],[0,0,-1],()=>F.conduit(h,5),{both:1,on:['main_mast']});
 K.stick([8.9,14.7,9],[0,0,-1],()=>F.vent(.5,.5),{both:1,on:['main_mast']});K.stick([7.95,18.55,9],[0,0,-1],()=>F.door(.5,.85),{both:1,on:['main_mast']});K.stick([8.6,16.8,9],[0,0,-1],()=>F.panel(.8,.55),{both:1,on:['main_mast']});K.stick([1,11.68,-.95],[1,0,0],()=>F.door(.7,1.65),{on:['main_mast']});
 // bulkhead doors and fittings on the boat deck and behind the bridge
 K.stick([0,8.95,-3.7],[1,0,0],()=>F.door(.78,1.8),{both:1,on:['hull']});K.stick([0,9.2,-1.5],[1,0,0],()=>F.vent(1.2,.9),{both:1,on:['hull']});K.stick([0,8.2,-2.7],[1,0,0],()=>F.conduit(2.3,4),{both:1,on:['hull']});K.stick([0,9.4,-4.6],[1,0,0],()=>F.jbox(.34,.44,.15),{both:1,on:['hull']});K.stick([0,7.92,0],[1,0,0],()=>F.ladder(2.72),{on:['hull']});
};
