const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`R.render=()=>{};E.auto=false;E.setSea(1);const o=[],v=new THREE.Vector3(),qq=new THREE.Quaternion(),D=180/Math.PI;let worst=0,spin=0,wr=0,wd=0;
 const te=k=>{const g=drive.sides[k].rd;ship.updateMatrixWorld(true);const a=new THREE.Vector3(0,0,0).applyMatrix4(g.matrixWorld),b=new THREE.Vector3(-1,0,0).applyMatrix4(g.matrixWorld).sub(a);const p=ship.rotation.y,fx=-Math.sin(p),fz=-Math.cos(p);const starb=b.x*-fz+b.z*fx,aft=-(b.x*fx+b.z*fz);return Math.atan2(starb,aft)*D};
 const spinDir=k=>{const g=drive.sides[k].rot;ship.updateMatrixWorld(true);const a=new THREE.Vector3(0,1,0).transformDirection(g.matrixWorld);return a};
 const go=(sec,f)=>{f&&f();for(let i=0;i<sec*75;i++){const a0=drive.state.theta;const d0=drive.sides[0].rd.rotation.y;__step(1);const da=((drive.state.theta-a0)%6.2831853+6.2831853)%6.2831853;wr=Math.max(wr,Math.abs(da-phys.s.shaft*6.2831853/75));wd=Math.max(wd,Math.abs(drive.sides[0].rd.rotation.y-d0)*D)}
  o.push([orders[order][0].padEnd(15),'kn',v_().padStart(5),'rpm',(phys.s.shaft*60).toFixed(0).padStart(3),'pitch%',(phys.s.pitchP/1.3*100).toFixed(0).padStart(4),'T kN',(phys.s.T/1e3).toFixed(0).padStart(5),'cav',drive.state.cav[0].toFixed(2),'ratio',drive.state.ratio[0].toFixed(2),'rud ord',rud.toFixed(0),'act',phys.s.delta.toFixed(1),'mesh stb/port',te(0).toFixed(1),te(1).toFixed(1),'ROT',(phys.s.r*D*60).toFixed(0)].join(' '))};
 const v_=()=>(phys.s.u/.5144).toFixed(1);
 go(20,()=>order=1);for(const k of[2,3,4,5,6]){go(12,()=>order=k);go(90)}
 const a1=spinDir(0),b1=spinDir(1);const th=drive.state.theta;__step(1);const a2=spinDir(0),b2=spinDir(1);const F=new THREE.Vector3(-Math.sin(ship.rotation.y),0,-Math.cos(ship.rotation.y));o.push('seen from astern: starboard '+(a1.clone().cross(a2).dot(F)>0?'clockwise':'anticlockwise')+', port '+(b1.clone().cross(b2).dot(F)>0?'clockwise':'anticlockwise'));
 go(3,()=>rud=35);go(7);go(4,()=>rud=-35);go(10);go(4,()=>rud=5);go(10,()=>rud=0);go(5,()=>order=1);go(30);go(120);go(10,()=>order=0);go(80);go(10,()=>order=4);go(60);
 o.push('largest gap between drawn rotation and shaft speed: '+(wr*D).toFixed(4)+' deg per frame; largest rudder step '+wd.toFixed(3)+' deg per frame');
 console.warn('\\n'+o.join('\\n'));R.render=rr;__step(1);const a=[0,0];`);
s=s.replace('.slice(0,1500)','');module._compile(s,__dirname+'/h.js');
