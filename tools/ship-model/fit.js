// Deck fittings: mooring gear, hatches, flight deck edge rails and markings, staffs, whip antennas. Places as in the first model.
'use strict';
const{V,T,circle,rrect,mm,pt}=require('./kernel.js');
module.exports=(K,H)=>{const F=H.F,P=(n,m,f)=>K.part(n,m,{fine:!!f}),at=(...a)=>{const f=a.pop();return K.at(a.reduce(mm),f)},D=x=>H.deckY(x);
 const slope=x=>{const s=(D(x+.05)-D(x-.05))/.1;return Math.abs(s)<.2?s:0},on=(x,z,a,f)=>at(T.move(x,D(x),z),T.rz(Math.atan(slope(x))),T.ry(a),f);
 const Y=[0,1,0];let pipeCut=false;
 // windlass: bed, gear case, chain wheel with band brake, warping drum
 K.both(()=>{const n='ground_tackle';on(42.1,1.04,0,()=>{P(n,'weapon_grey');K.box(-.58,.58,0,.07,-.56,.56,.015,2);K.box(-.5,.42,.06,.62,-.52,-.3,.05,3);K.box(-.2,.2,.55,.86,-.5,-.32,.06,3);K.box(-.16,.16,.06,.7,.17,.25,.03,2);
   P(n,'steel');K.cyl([0,.6,-.34],[0,.6,.5],.055,18);P(n,'metal_dark');K.lathe([[.14,-.13],[.36,-.12],[.36,-.09],[.24,-.05],[.21,0],[.24,.05],[.36,.09],[.36,.12],[.14,.13]],32,[0,.6,.02],[0,0,1]);P(n,'steel');for(let i=0;i<8;i++){const a=i/8*6.2832;K.at(mm(T.move(0,.6,.02),T.rz(a)),()=>K.box(.2,.31,-.035,.035,-.045,.045,.01))}
   P(n,'weapon_grey');K.lathe([[.1,.27],[.27,.28],[.27,.31],[.17,.36],[.16,.44],[.19,.5],[.24,.53],[.24,.56],[.06,.565]],28,[0,.6,0],[0,0,1]);P(n,'rubber_black');K.lathe([[.375,-.21],[.385,-.205],[.385,-.145],[.375,-.14],[.34,-.14],[.34,-.21]],32,[0,.6,0],[0,0,1]);
   P(n,'steel',1);K.rod([.36,.1,-.18],[.36,.82,-.18],.018,8);K.tube(circle(.11,16).map(p=>[.36+p[0],.84,-.18+p[1]]),.012,6,{closed:1});K.rod([.25,.84,-.18],[.47,.84,-.18],.009,6);K.rod([.36,.84,-.29],[.36,.84,-.07],.009,6);for(const x of[-.5,.5])for(const z of[-.48,0,.48])K.cyl([x,.07,z],[x,.1,z],.022,6);
   P(n,'weapon_grey');K.lathe([[0,-.52],[.15,-.51],[.17,-.47],[.17,-.2],[.1,-.16]],22,[-.05,.36,-.32],[0,0,1].map((v,i)=>i==2?1:0));});
  // deck pipe: a hole in the deck, a collar round it, and the hawse pipe that runs down to the mouth in the anchor pocket (deck.js)
  const{M,mouth}=H.hawse,m=pt(M,mouth),dn=V.nrm([M[2],M[6],M[10]]),X=43.92,Zp=1.83,d0=D(X),top=[X,d0+.1,Zp],N=36,RI=.215;
  if(!pipeCut){pipeCut=true;for(const s of[1,-1])K.cut('hull|deck_grey|big',p=>p[1]>5&&p[1]<5.6?[p[0],p[2]*s]:null,circle(.25,14,X,Zp))}
  on(X,Zp,0,()=>{P(n,'weapon_grey');K.lathe([[.38,0],[.38,.03],[.36,.045],[.3,.05],[.29,.075],[.285,.17],[.3,.19],[.31,.215],[.3,.245],[.27,.262],[.24,.25],[.222,.215],[RI,.16],[RI,.1]],N,[0,0,0],Y);P(n,'steel',1);for(let i=0;i<10;i++){const a=(i+.5)/10*6.2832;K.cyl([.337*Math.cos(a),.045,.337*Math.sin(a)],[.337*Math.cos(a),.066,.337*Math.sin(a)],.016,6)}});
  P('anchors','panel_grey');{const R=[];for(let k=0;k<=12;k++){const t=k/12,c0=[X,d0+.1-.34*t,Zp],c1=V.add(m,V.mul(dn,-.62*(1-t))),w=t*t*(3-2*t),r=[];for(let i=0;i<=N;i++){const a=-i/N*6.2832,c=Math.cos(a),s=Math.sin(a),A=V.add(c0,[RI*c,0,RI*s]),B=V.add(c1,V.add(V.mul([M[0],M[4],M[8]],.2*c),V.mul([M[1],M[5],M[9]],.2*s)));r.push(V.lerp(A,B,w))}R.push(r.reverse())}H.grid(R)}
  // chain, link by link, from the wheel through the stopper, over the rim of the deck pipe, down the hawse pipe and to the ring of the anchor
  const loc=p=>pt(M,p),sag=(p,y)=>[p[0],p[1]-y,p[2]],bend=V.add(m,V.mul(dn,-.62));
  const C=[[42.18,D(42.1)+.92,1.06],[42.42,D(42.4)+.72,1.09],[42.62,D(42.6)+.3,1.13],[42.82,D(42.8)+.1,1.23],[43.1,D(43.1)+.09,1.382],[43.42,D(43.4)+.14,1.557],[43.62,d0+.27,1.666],[43.72,d0+.315,1.721],[43.80,d0+.27,1.765],[43.855,d0+.14,1.797],[43.88,d0-.02,1.83],V.lerp(bend,m,.35),V.lerp(bend,m,.75),loc([.05,.43,-.6]),loc([.05,.47,-.44]),loc([.05,.52,-.335])],S=[];
  for(let i=0;i<C.length-1;i++)for(let k=0;k<30;k++){const t=k/30,q=[C[Math.max(0,i-1)],C[i],C[i+1],C[Math.min(C.length-1,i+2)]];S.push([0,1,2].map(e=>.5*(2*q[1][e]+(q[2][e]-q[0][e])*t+(2*q[0][e]-5*q[1][e]+4*q[2][e]-q[3][e])*t*t+(3*q[1][e]-q[0][e]-3*q[2][e]+q[3][e])*t*t*t)))}S.push(C[C.length-1]);S.reverse();
  // links are 17 cm long and turned a quarter against each other; the last one hangs in the ring
  P(n,'steel');const link=[];for(let i=0;i<=5;i++){const a=-Math.PI/2+i/5*Math.PI;link.push([.047+.047*Math.cos(a),.05*Math.sin(a)])}for(let i=0;i<=5;i++){const a=Math.PI/2+i/5*Math.PI;link.push([-.047+.047*Math.cos(a),.05*Math.sin(a)])}
  let acc=0,j=0,prev=S[0];for(let i=1;i<S.length;i++){acc+=V.len(V.sub(S[i],S[i-1]));if(acc>=.137){const c=V.lerp(prev,S[i],.5),d=V.nrm(V.sub(S[i],prev)),s=V.nrm(V.cross(d,Math.abs(d[1])>.95?[1,0,0]:Y)),u=V.cross(s,d),q=j++%2?s:u;K.tube(link.map(p=>V.add(c,V.add(V.mul(d,p[0]),V.mul(q,p[1])))),.021,10,{closed:1});prev=S[i];acc=0}}
  // chain stopper: two cheeks with a bar across the chain
  on(43.2,1.437,-.503,()=>{P(n,'weapon_grey');K.box(-.2,.2,0,.05,-.24,.24,.01);for(const s of[-1,1])K.box(-.13,.13,.04,.22,s*.13-.03,s*.13+.03,.012);P(n,'metal_dark');K.box(-.03,.03,.16,.2,-.2,.2,.01);K.cyl([0,.19,-.2],[0,.19,-.16],.04,10)});
  // bollards on their base plates; small vent posts
  for(const[x,z,ang,w]of[[39.7,3.735,.23,1.2],[45.48,2.54,.34,1.15],[35.1,4.885,.13,1.25],[-31.6,0,0,0]])if(w)on(x,z,-ang*-1,()=>bollard(w));
  P('deck_hatches','panel_grey');on(43.3,2.59,0,()=>hatch(.78,.78));});
 function bollard(w){const n='bollards';P(n,'weapon_grey');K.box(-w/2,w/2,-.004,.05,-.2,.2,.015,2);for(const s of[-1,1]){K.lathe([[.17,.04],[.135,.07],[.135,.5],[.165,.54],[.175,.58],[.165,.63],[.1,.655],[0,.66]],26,[s*w*.29,0,0],Y);P(n,'steel',1);K.cyl([s*w*.29-.2,.36,0],[s*w*.29+.2,.36,0],.022,8);P(n,'weapon_grey')}P(n,'steel',1);for(const x of[-w/2+.05,0,w/2-.05])for(const z of[-.15,.15])K.cyl([x,.05,z],[x,.075,z],.018,6)}
 function hatch(w,l){const n='deck_hatches';P(n,'panel_grey');K.box(-w/2,w/2,-.01,.2,-l/2,l/2,.02,2);P(n,'rubber_black');K.box(-w/2-.005,w/2+.005,.2,.215,-l/2-.005,l/2+.005,.004);P(n,'panel_grey');K.box(-w/2-.03,w/2+.03,.215,.275,-l/2-.03,l/2+.03,.02,2);P(n,'steel',1);for(const s of[-1,1]){K.cyl([-w/2-.05,.24,s*l*.3-.07],[-w/2-.05,.24,s*l*.3+.07],.024,10);K.box(-w/2-.05,-w/2+.12,.268,.286,s*l*.3-.035,s*l*.3+.035,.005);K.box(w/2+.02,w/2+.06,.14,.28,s*l*.3-.03,s*l*.3+.03,.006)}K.tube(circle(.13,18).map(p=>[p[0],.34,p[1]]),.013,7,{closed:1});K.rod([-.13,.34,0],[.13,.34,0],.01,6);K.rod([0,.34,-.13],[0,.34,.13],.01,6);K.cyl([0,.27,0],[0,.35,0],.022,10)}
 K.at(T.move(48.97,D(48.97),0),()=>bollard(1.3));on(46.98,.2,0,()=>hatch(.92,.92));
 on(43.5,.55,0,()=>{const n='ground_tackle';P(n,'weapon_grey');K.lathe([[.27,0],[.27,.04],[.2,.07],[.19,.22],[.24,.26],[.15,.36],[.135,.62],[.17,.78],[.235,.84],[.235,.9],[.16,.94],[0,.95]],30,[0,0,0],Y);for(let i=0;i<6;i++){const a=i/6*6.2832;K.at(T.ry(a),()=>K.box(.13,.175,.34,.78,-.018,.018,.008))}});
 // jack staff with its lamp box as in the first model, ensign staff with stay
 {const j='jackstaff',e='ensign_staff';P(j,'weapon_grey');K.lathe([[.1,6.25],[.1,6.28],[.045,6.31],[.04,8.2],[.03,9.1],[.045,9.12],[.045,9.16],[0,9.18]],16,[52.5,0,0],Y);for(const s of[-1,1])K.rod([52.0,6.27,s*.3],[52.48,7.3,0],.016,8);P(j,'radome_white');K.box(52.42,52.6,7.45,7.7,-.085,.085,.02,2);
  P(e,'weapon_grey');K.tube([[-52,4.98,0],[-53.4,9.28,0]],t=>.05-.018*t,16);K.lathe([[.12,4.97],[.12,5.0],[.06,5.03]],18,[-52,0,0],Y);K.rod([-50.66,4.98,0],[-52.62,6.9,0],.022,10);K.ball([-53.41,9.3,0],.05,14);P(e,'radome_white');K.box(-53.3,-52.97,8.42,8.72,-.14,.14,.03,2);P(e,'steel',1);K.rod([-52.08,5.4,.05],[-53.38,9.2,.03],.005,5)}
 // flight deck edge: leaning stanchions with three rails, as in the reference picture
 {const n='flight_deck_nets',side=(A,B,out)=>{// A,B foot line; out = outward vector at the top
   const L=V.len(V.sub(B,A)),N=Math.round(L/1.5),h=1.05,q=(t,v)=>V.add(V.add(V.lerp(A,B,t),V.mul(out,v)),[0,v*h,0]);
   for(let i=0;i<=N;i++){const t=i/N;P(n,'panel_grey');K.rod(q(t,0),q(t,1),.024,10);const f=q(t,0);K.box(f[0]-.06,f[0]+.06,f[1]-.03,f[1]+.03,f[2]-.06,f[2]+.06,.01);}
   P(n,'panel_grey');for(const v of[.34,.67,.98])K.rod(q(0,v),q(1,v),.02,8)};
  K.both(()=>{side([-53.4,5.02,6.24],[-36.02,5.02,6.44],[0,0,.31]);
   P(n,'panel_grey');K.box(-35.72,-33.73,4.97,5.8,5.55,6.28,.035,3);P(n,'steel',1);for(const x of[-35.4,-34.05])K.box(x-.05,x+.05,5.55,5.68,5.53,5.56,.006);K.box(-35.74,-33.71,5.6,5.612,5.545,6.29,.002);K.tube([[-35.0,5.8,5.8],[-35.0,5.87,5.8],[-34.5,5.87,5.8],[-34.5,5.8,5.8]],.012,6,{bend:.03})});
  side([-53.43,5.02,-6.3],[-53.43,5.02,-.9],[-.3,0,0]);side([-53.43,5.02,.9],[-53.43,5.02,6.3],[-.3,0,0]);side([-53.43,5.02,-.88],[-53.43,5.02,.88],[-.3,0,0])}
 // markings as in the first model; flush lashing points round the landing circle (usual on such decks, exact places not known)
 {K.part('deck_markings','marking',{big:1});const y=4.988,c=[-43.79,y,0],disc=(r0,r1,N)=>{for(let i=0;i<N;i++){const a=i/N*6.28318530718,b=(i+1)/N*6.28318530718,q=(r,t)=>[c[0]+r*Math.cos(t),y,c[2]+r*Math.sin(t)];K.face([q(r1,a),q(r0,a),q(r0,b),q(r1,b)],[],[0,1,0])}};disc(2.85,3.07,112);disc(.85,1.04,64);
  const bar=(x0,x1,z0,z1)=>K.face([[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]],[],[0,1,0]);bar(-52.56,-46.84,-.1,.1);bar(-40.62,-31.34,-.1,.1);bar(-40.73,-40.53,-5.68,5.68);
  for(let x=-51.5;x<-32;x+=2.45)for(let z=-4.9;z<5;z+=2.45){at(T.move(x,4.98,z),()=>{P('lashing_points','metal_dark',1);K.lathe([[.075,.001],[.072,.007],[.055,.008],[.05,.002],[0,.002]],12,[0,0,0],Y);P('lashing_points','steel',1);K.rod([-.052,.006,0],[.052,.006,0],.007,5);K.rod([0,.006,-.052],[0,.006,.052],.007,5)})}}
 // draught marks at bow, middle and stern on both sides; figures 10 cm high in metres and even decimetres. Where they sit on this ship is not known.
 for(const[x0,sd]of[[42.5,1],[42.5,-1],[3,1],[3,-1],[-48.5,1],[-48.5,-1]]){const G=[],NY=18,W=.4;for(let j=0;j<=NY;j++)for(let i=0;i<3;i++){const x=x0+(i/2-.5)*W*sd,y=-1.37+3.5*j/NY,h=K.hit([x,y,sd*20],[0,0,-sd],['hull']);G.push(h&&{p:V.add(h.p,V.mul(h.n,.006)),n:h.n,d:[x,y]})}
  K.part('draught_marks','decal');const id=G.map(g=>g?K.vert(g.p,g.n,g.d):-1);for(let j=0;j<NY;j++)for(let i=0;i<2;i++){const a=j*3+i,q=[id[a],id[a+1],id[a+4],id[a+3]];if(Math.min(...q)>=0)K.quad(...q)}}
 // whip antennas on their tuners
 {const n='whip_antennas',whip=(b,t,br)=>{const d=V.nrm(V.sub(t,b)),q=k=>V.add(b,V.mul(d,k));P(n,'metal_dark');K.lathe([[.075,-.03],[.085,0],[.085,.1],[.06,.14],[.055,.5],[.07,.52],[.07,.6],[.045,.66],[.034,.9]],16,b,d);const L=V.len(V.sub(t,b));K.tube([q(.85),q(L*.5),t],k=>.026-.018*k,8);K.lathe([[.034,-.05],[.034,.05]],8,q(L*.5),d);K.lathe([[.022,-.04],[.022,.04]],8,q(L*.75),d);if(br)br()};
  K.both(()=>{const box=(x,y,z,w,h,d)=>()=>{P(n,'panel_grey');K.box(x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2,.025,2);P(n,'steel',1);for(const u of[-1,1])for(const v of[-1,1])K.cyl([x+u*(w/2-.05),y+v*(h/2-.05),z+d/2],[x+u*(w/2-.05),y+v*(h/2-.05),z+d/2+.012],.012,6)};
   whip([11.52,9.5,6.12],[8.9,19.48,6.78],box(11.5,9.0,5.98,.5,.96,.5));whip([15.5,9.5,6.13],[12.88,19.48,6.79],box(15.5,9.0,5.98,.5,.96,.5));whip([-16.18,10.53,3.24],[-18.7,20.23,3.4],box(-16.18,10.46,3.14,.45,.12,.48));whip([-5.82,9.22,5.9],[-8.34,20.53,5.67],box(-5.83,8.9,5.95,.44,.68,.4));whip([-3.72,13.62,3.23],[-5.15,21.93,3.58]);whip([15.42,13.76,2.93],[14.38,22.52,3.02])});
  whip([10.2,16.34,0],[9.79,23.11,1.3])}
};
