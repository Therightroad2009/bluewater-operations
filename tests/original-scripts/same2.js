// node rnd.js dir : who draws random numbers, scene by scene (count per caller)
const fs=require('fs');process.argv=[process.argv[0],process.argv[1],process.argv[2]];let s=fs.readFileSync(__dirname+'/same.js','utf8');
s=s.replace("const snap=","const mr=Math.random;let q=1;Math.random=()=>/three.min/.test(new Error().stack.split(String.fromCharCode(10))[2]||'')?(q=q*16807%2147483647)/2147483647:mr();const snap=");
module._compile(s,__dirname+'/same.js');
