// WATER ON THE SHIP'S SIDES. Remembers, every 2 m along the hull and on each side, how high the sea has just reached. The ship's paint
// (shipmat.js) reads it: wet shine, foam sheets that run down exposed plating. Visual only. Water on the foredeck: deckwater.js.
//
// Row 0 port, row 1 starboard (heights in m above the design waterline): x sea level now, y wet up to here, z strength of the running foam, w top of the running sheet.
// Row 2, from column 56: the streaks below the foredeck. x place, y size, z and w water that leaves the deck there to port and starboard (from deckwater.js).
// EST: drying and draining times are chosen by eye. The deck height (5.2 m) and bulwark (6.3 m) are read from the model; positions of the scuppers are typical, not known.
(function(root){
const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),N=56,X0=-56,DECK=5.2,RAIL=6.3,D0=18,D1=53,GAP=5,SC=[];{const h=v=>{const s=Math.sin(v*127.1)*43758.5;return s-Math.floor(s)};for(let k=0;k<7;k++)SC.push([(h(k+1)-.5)*2.6,h(k+9)<.3?0:.45+.55*h(k+21)])} // scuppers: uneven spacing, some hardly run
const make=()=>{const d=new Float32Array(64*3*4),top=[new Float32Array(N),new Float32Array(N)],run=[new Float32Array(N),new Float32Array(N)],sheet=[new Float32Array(N),new Float32Array(N)],was=[new Float32Array(N),new Float32Array(N)],fall=new Float32Array(14),mean=[new Float32Array(N),new Float32Array(N)],pk=[new Float32Array(N),new Float32Array(N)];let first=true;SC.forEach((s,k)=>d.set([s[0],s[1],0,0],(128+N+k)*4));
 return{data:d,fall,run,top,sheet,
  // yl(k,i): sea level at point i of side k, in the ship's own height
  step(dt,yl){
   for(const k of[0,1])for(let i=0;i<N;i++){const y=cl(yl(k,i),-6,12);if(first){top[k][i]=sheet[k][i]=was[k][i]=mean[k][i]=pk[k][i]=y}
     const v=(y-was[k][i])/dt;was[k][i]=y;
     // exposed plating stays wet for about a quarter of a minute; the water on it runs down much faster
     top[k][i]=Math.max(y,top[k][i]+(y-.3-top[k][i])*Math.min(1,dt/13));sheet[k][i]=Math.max(y,sheet[k][i]-(.8+.3*(sheet[k][i]-y))*dt);
     // foam runs only where a crest has just stood clearly higher than the usual waterline of that spot, and is now dropping away (waves, pitch and roll all count)
     mean[k][i]+=(y-mean[k][i])*Math.min(1,dt/9);pk[k][i]=Math.max(y,pk[k][i]-.5*dt);const ex=cl((pk[k][i]-mean[k][i]-.45)/1.5);
     run[k][i]=cl(run[k][i]*Math.exp(-dt/(1.6+1.6*ex))+cl(-v-.4,0,2.5)*ex*dt*1.1);
     const q=(k*64+i)*4;d[q]=y;d[q+1]=top[k][i];d[q+2]=run[k][i];d[q+3]=sheet[k][i]}
   first=false;
   for(let k=0;k<7;k++){d[(128+N+k)*4+2]=fall[k*2];d[(128+N+k)*4+3]=fall[k*2+1]}},
  at(X){return cl((X-X0)/2,0,N-1)|0}}};
if(typeof module!=='undefined'){module.exports={make,N,X0,DECK,RAIL};return}
const one=make(),tex=new THREE.DataTexture(one.data,64,3,THREE.RGBAFormat,THREE.FloatType);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.needsUpdate=true;
root.WETSHIP={...one,tex,uniform:{value:tex},deck:{value:null},clock:{value:0},DECK,RAIL,D0,D1,GAP,SC,step(dt,yl){one.step(dt,yl);tex.needsUpdate=true}};
})(typeof window!=='undefined'?window:globalThis);
