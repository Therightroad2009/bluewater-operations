const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`const o=[];for(let i=0;i<160;i++){__step(1);if(i%8==0){const C=bow.state.C.S.slice(18).filter(c=>c.i%3==2);o.push('b'+__bow().toFixed(1)+' '+C.map(c=>c.x+':'+c.yl.toFixed(1)+(c.on?'w':'-')+c.vn.toFixed(1)+'/'+c.wr.toFixed(1)+'/'+c.e.toFixed(1)).join(' ')+' n'+bow.state.fresh)}}console.warn(o.join('\\n'));const a=[0,0];`);
s=s.replace("slice(0,1500)","slice(0,6000)");module._compile(s,__dirname+'/h.js');
