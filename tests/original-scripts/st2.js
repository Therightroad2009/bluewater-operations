const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`console.warn(JSON.stringify(bow.state.bs.value.map(v=>[+v.x.toFixed(2),+v.y.toFixed(2)])),bow.state.falls.length,U.bws.value,bow.state.C.S.slice(0,18).map(c=>c.x+':'+c.vn.toFixed(1)+'w'+c.wet.toFixed(1)).join(' '));const a=[0,0];`);
s=s.replace("slice(0,1500)","slice(0,6000)");module._compile(s,__dirname+'/h.js');
