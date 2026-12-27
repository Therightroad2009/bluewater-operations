const f=(sec,pre,setup,at=[])=>new Function(`window.__S={sec:${sec},pre:${pre},at:[${at.map(([t,c])=>`[${t},()=>{${c}}]`).join(',')}]};E.auto=false;${setup}`);
const cam=(r,az,el)=>`CAM.orbit(-(${az}-.6)/.005,(${el}-.22)/.004);CAM.zoom(${r}/260);`;
const free=(X,Y,Z)=>`FREE.toggle();{const F0=FREE.update;FREE.update=()=>{const a=phys.s.psi,s=Math.sin(a),c=-Math.cos(a);FREE.goto(x+s*(${X})-c*(${Z}),${Y},z+c*(${X})+s*(${Z}),a+Math.PI/2*Math.sign(-(${Z}))*(${Z}?1:0),0)}};`;
const go=(o,u,T,n)=>`order=${o};phys.s.u=${u}*.5144;phys.s.T=${T};phys.s.shaft=${n};phys.s.pitchP=1.3;`;
const geo=(la,lo,h)=>`FREE.toggle();{const q=Geo.toLocal(${la},${lo}),s=Geo.toLocal(Geo.AREA.start.lat,Geo.AREA.start.lon);FREE.goto(q.e-s.e,${h},s.n-q.n,-1,0)}`;
module.exports={
 ladder:f(36,12,'E.setSea(1);E.setWind(65,4);order=1;'+free(55,8,30),[[3.0,'bow.state.hit={n:bow.state.hit.n+1,v:0.8,out:false,side:1}'],[8.5,'bow.state.hit={n:bow.state.hit.n+1,v:1.5,out:false,side:1}'],[14.0,'bow.state.hit={n:bow.state.hit.n+1,v:2.5,out:true,side:1}'],[19.5,'bow.state.hit={n:bow.state.hit.n+1,v:4,out:true,side:1}'],[25.0,'bow.state.hit={n:bow.state.hit.n+1,v:6,out:true,side:1}'],[30.5,'bow.state.hit={n:bow.state.hit.n+1,v:9,out:true,side:1}']]),
 rough5:f(40,60,"E.setSea(5);E.setWind(65,24);phys.s.psi=65*Math.PI/180;"+go(4,17,4e5,2.4)+free(50,9,30)),
 sea9:f(40,40,"E.go('storm',0);E.setSea(9);phys.s.psi=E.sea.from*Math.PI/180;"+go(3,8,2e5,1.7)+free(50,14,35)),
 cam5:f(30,60,"E.setSea(5);E.setWind(65,24);phys.s.psi=65*Math.PI/180;"+go(4,17,4e5,2.4)+'CAM.zoom(.01);'),
 cam7:f(30,40,"E.setSea(7);E.setWind(65,36);phys.s.psi=65*Math.PI/180;"+go(3,10,2e5,1.7)),
 calm2:f(24,30,"E.setSea(2);E.setWind(65,8);phys.s.psi=65*Math.PI/180;"+go(4,17,4e5,2.4)+free(50,9,30)),
 fast10:f(24,40,"E.setSea(6);E.setWind(65,30);phys.s.psi=65*Math.PI/180;$('tc').value=10;"+go(4,14,4e5,2.4)+free(50,9,30)), thunder:f(55,12,"E.go('storm',0);"+go(2,7,9e4,1.05)), reef:f(14,8,geo(12.601,-81.681,-3)), shore:f(20,8,'window.__shore=1;'+geo(12.56,-81.688,6)),
 orders:f(60,8,'E.setSea(2);$("tc").value=1;order=1;'+free(-10,8,30),[[4,'order=2;phys.s.u=3'],[16,'order=3;phys.s.u=5'],[26,'order=4;phys.s.u=8'],[36,'order=5;phys.s.u=11'],[46,'order=6;phys.s.u=13']]),
 // every order in turn, close beside the engine room
 ordersL:f(130,20,'E.setSea(2);order=1;'+free(-10,8,30),[[8,'order=2'],[30,'order=3'],[50,'order=4'],[70,'order=5'],[90,'order=6']]),
 stop:f(60,10,'E.setSea(2);'+go(6,28,1e6,3.88)+free(-10,8,30),[[6,'order=1'],[36,'order=0']]),
 def:f(30,12,go(4,18,4.2e5,2.5)),
 calm:f(24,14,'E.setSea(1);E.setWind(65,4);order=1;'+free(0,6,22)),
 moderate:f(24,20,'E.setSea(4);E.setWind(65,18);'+go(3,12,2e5,1.7)+free(10,6,20)),
 rough:f(30,30,"E.setSea(6);E.setWind(65,32);"+go(3,12,2e5,1.7)+free(20,9,22)),
 storm:f(40,30,"E.go('storm',0);E.setSea(8);"+go(3,8,2e5,1.7)+free(20,12,25)),
 rain:f(20,12,"E.go('rain',0);"+go(2,7,9e4,1.05)+free(5,12,12)),
 stern:f(16,8,go(5,24,7.4e5,3.33)+free(-62,4,0)), bow:f(16,8,go(5,24,7.4e5,3.33)+free(62,4,0)), beam:f(16,8,go(5,24,7.4e5,3.33)+free(-5,6,16)), far:f(16,8,go(5,24,7.4e5,3.33)+free(-5,30,700)),
 uprop:f(16,8,go(6,28,1e6,3.88)+free(-46,-4,14)), uslow:f(16,8,go(2,7,9e4,1.05)+free(-46,-4,14)), mast:f(20,8,"E.setWind(65,34);"+go(4,18,4.2e5,2.5)+free(6,22,8)),
 mute:f(16,8,go(4,18,4.2e5,2.5)+free(-10,8,30),[[5,'audio.toggle()'],[10,'audio.toggle()']]),
 dive:f(18,8,go(5,24,7.4e5,3.33)+'window.__Y=6;'+free(-40,'window.__Y',16),[[5,'__Y=-4'],[11,'__Y=6']])};

Object.assign(module.exports,{
 d1:f(24,8,go(5,24,7.4e5,3.33)+'window.__Y=6;'+free(-20,'window.__Y',18),[[8,'__Y=-5'],[16,'__Y=5']]),
 wcross:f(16,6,'E.setSea(2);order=1;'+'window.__Y=2;'+free(0,'window.__Y',22)+'const F1=FREE.update;FREE.update=(a,b)=>{window.__n=(window.__n||0)+1;window.__Y=2-Math.min(6,Math.max(0,__n-300)*.025);F1(a,b)}'),
 u0:f(16,6,'E.setSea(1);E.setWind(65,4);order=1;phys.s.u=0;'+free(400,-12,300)),u0r:f(16,6,"E.setSea(5);E.setWind(65,24);order=1;phys.s.u=0;"+free(400,-5,300)),
 uidle:f(16,6,'E.setSea(2);order=1;'+free(-10,-6,20)),u12:f(16,8,'E.setSea(2);'+go(3,12,2e5,1.7)+free(-10,-6,20)),u28:f(16,8,'E.setSea(2);'+go(6,28,1e6,3.88)+free(-10,-6,20)),
 up12:f(16,8,'E.setSea(2);'+go(3,12,2e5,1.7)+free(-50,-6,10)),up28:f(16,8,'E.setSea(2);'+go(6,28,1e6,3.88)+free(-50,-6,10)),ufar:f(16,8,'E.setSea(2);'+go(6,28,1e6,3.88)+free(-50,-10,300)),urain:f(16,8,"E.go('rain',0);order=1;"+free(300,-4,200)),
 ustart:f(40,8,'E.setSea(2);order=1;'+free(-40,-6,14),[[4,'order=6'],[26,'order=1']])});

module.exports.under2=f(12,4,"E.go('storm',0);E.setSea(6);E.setWind(65,32);"+go(4,8,4e5,2.4)+free(40,-6,25));
