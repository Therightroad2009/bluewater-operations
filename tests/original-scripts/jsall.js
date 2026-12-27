// node jsall.js dir view : script time per picture with drawing left out (mean and worst of 300)
const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8').replace("const [,,dir,out,...want]=process.argv","const dir=process.argv[2],out='',want=[process.argv[3]]")
 .replace("const a=[];for(let i=0;i<3;i++)","R.render=()=>{};const Q=[];for(let i=0;i<400;i++){const t=__real();__step(1);if(i>99)Q.push(__real()-t)}Q.sort((x,y)=>x-y);console.warn('JS mean '+(Q.reduce((p,c)=>p+c)/300).toFixed(2)+' ms, median '+Q[150].toFixed(2)+', 99 % '+Q[296].toFixed(2));R.render=rr;const a=[];for(let i=0;i<1;i++)")
 .replace("a[1].toFixed","a[0].toFixed").replace(/await p\.screenshot\([^)]*\);/,'');module._compile(s,__dirname+'/h.js');
