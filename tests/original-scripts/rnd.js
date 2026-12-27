// node rnd.js dir : who draws random numbers, scene by scene (count per caller)
const fs=require('fs');process.argv=[process.argv[0],process.argv[1],process.argv[2]];let s=fs.readFileSync(__dirname+'/same.js','utf8');
s=s.replace("const snap=","const C={},mr=Math.random;Math.random=()=>{const k=(new Error().stack.split(String.fromCharCode(10))[2]||'').slice(-34);C[k]=(C[k]||0)+1;return mr()};L.push=function(x){Array.prototype.push.call(this,x.slice(0,12)+JSON.stringify(C))};const snap=");
module._compile(s,__dirname+'/same.js');
