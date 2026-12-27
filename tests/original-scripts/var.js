const fs=require('fs');let s=fs.readFileSync(__dirname+'/h.js','utf8');
s=s.replace(/fin\(\);const a=\[\];for[\s\S]*?a\.sort\(\(x,y\)=>x-y\);/,`fin();const T=()=>{let b=1e9;for(let i=0;i<4;i++){const t=__real();__step(1);fin();b=Math.min(b,__real()-t)}return Math.round(b)};const o={},M=sea.material,f0=M.fragmentShader,v0=M.vertexShader;
 const w=(n,a,b)=>{if(a!==null&&!f0.includes(a)){o[n]='MISSING';return}M.fragmentShader=a?f0.replace(a,b):f0;M.needsUpdate=true;__step(1);o[n]=T()};
 w('base',null);w('noWaves','dist<5000.?Hg','dist<-1.?Hg');w('noRipple',/vec2 g=sr\\(.*?;/s.exec(f0)[0],'vec2 g=vec2(0.);');w('noWhite','if(wind>9.&&','if(wind>9999.&&');w('noReef','reefOn>.5?','reefOn>5.?');w('flat','void main(){','void main(){gl_FragColor=vec4(0.,.1,.2,1.);if(wind>-1.)return;');w('base2',null);
 const a=[0,0];a.o=o;`).replace("return{ms:a[1].toFixed(0)","return{...a.o,ms:0");
module._compile(s,__dirname+'/h.js');
