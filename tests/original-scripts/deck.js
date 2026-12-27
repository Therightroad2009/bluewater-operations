global.window=global;require('../g/model.js');
const H={},E={};for(const[n,m,p]of MODEL.parts){if(m!='deck_grey'&&n!='hull')continue;const b=Buffer.from(p,'base64'),v=new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));for(let i=0;i<v.length;i+=9){const q=Array.from(v.slice(i,i+9),a=>a/200);const x=(q[0]+q[3]+q[6])/3,z=(q[2]+q[5]+q[8])/3,y=(q[1]+q[4]+q[7])/3;
 for(let X=8;X<=54;X+=2){const xs=[q[0],q[3],q[6]];if(Math.min(...xs)>X||Math.max(...xs)<X)continue;if(m=='deck_grey'){const ay=Math.max(q[1],q[4],q[7])-Math.min(q[1],q[4],q[7]);if(ay<.6)(H[X]=H[X]||new Set()).add(n+':'+y.toFixed(1))}else E[X]=Math.max(E[X]||0,q[1],q[4],q[7])}}}
for(let X=8;X<=54;X+=2)console.log(X,'hull top',E[X]?.toFixed(1),[...(H[X]||[])].slice(0,7).join(' '));
