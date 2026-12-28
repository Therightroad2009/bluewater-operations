// WATER ON THE SHIP. Remembers where the ship has been wetted, by what really happened there, and lets it run off and dry. The ship's paint
// (shipmat.js) reads it: damp and wet shine, runs, foam sheets on exposed plating. Visual only. Moving water on the foredeck: deckwater.js.
// WHAT WETS IT: the sea standing against the side (hullwater.js), every splash of the bow (bowspray.js), drops that land on deck, fine spray that the
// wind over the deck carries aft, rain by the direction a surface faces, dense fog. WHAT DRIES IT: draining, wind over the deck, sun; in simulated time.
//
// Row 0 port, row 1 starboard (heights in m above the design waterline): x sea level now, y wet up to here, z strength of the running foam, w top of the running sheet.
// Row 2, from column 56: what pours from the openings in the bow bulwark. x place, y width, z and w water that leaves the deck there to port and starboard (from deckwater.js).
// Rows 3 to 26: sides, port then starboard, x standing water, y dampness. Rows 27 to 34: the same from above.
// EST: drying and draining times are chosen by eye. The deck height (5.2 m) and bulwark (6.3 m) are read from the model.
(function(root){
const cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),N=56,X0=-56,DECK=5.2,RAIL=6.3;
// WHERE WATER LEAVES THE FOREDECK, each side the same: [place, width, height of the lower edge, height of the opening]. The two pairs of mooring openings, two slots above each other, as in the
// model (tools/ship-model/deck.js). Only these, by Alcon's wish (2026-12-28): the five small drain openings further forward stay shut, the water stands on deck until it has run aft to these.
const OUT=[[31.16,1.4,5.37,.6],[33.05,1.4,5.37,.6]];
const NY=12,Y0=-1,NZ=8,TZ=-7,ROWS=3+2*NY+NZ; // sides: 12 rows of 2 m from 1 m below the waterline; seen from above: 8 strips of 1.75 m
const make=()=>{const d=new Float32Array(64*ROWS*4),top=[new Float32Array(N),new Float32Array(N)],run=[new Float32Array(N),new Float32Array(N)],sheet=[new Float32Array(N),new Float32Array(N)],was=[new Float32Array(N),new Float32Array(N)],fall=new Float32Array(OUT.length*2),mean=[new Float32Array(N),new Float32Array(N)],pk=[new Float32Array(N),new Float32Array(N)];let first=true;OUT.forEach((o,k)=>d.set([o[0],o[1],0,0],(128+N+k)*4));
 // ---- the whole ship: f water that still runs or stands on the surface, w dampness that stays in the paint when it has run off; both 0..1 ----
 const fs=new Float32Array(2*N*NY),ws=new Float32Array(2*N*NY),ft=new Float32Array(N*NZ),wt=new Float32Array(N*NZ),hits=new Float32Array(2*N*NY); // hits: water thrown against each cell of the sides since hullfilm.js asked last
 // rain: [facing ahead, astern, starboard, port] for upright surfaces and one value for decks
 const rf=new Float32Array(4),rw=new Float32Array(4),W={rain:0,ax:0,az:0,sun:0,mist:0,topF:0,topW:0,dry:1};
 const add=(A,B,q,v)=>{A[q]=Math.min(1,A[q]+v*(1-.5*A[q]));if(B[q]<A[q])B[q]=A[q]};
 // water thrown against the side: k 0 port, 1 starboard; from height y0 up to y1; v amount
 // climb: the water is thrown up only now, with the speed that carries it to y1. It wets a place when it gets there, not before
 const LATE=24,TICK=.07,late=new Float32Array(LATE*2*N*NY);let slot=0,wait=0;
 const side=(X,k,y0,y1,v,climb)=>{const c=cl((X-X0)/2,0,N-1),i0=Math.max(0,Math.ceil(c-1.6)),i1=Math.min(N-1,Math.floor(c+1.6)),j0=Math.max(0,Math.floor((y0-Y0)/2)),j1=Math.min(NY-1,Math.floor((y1-Y0)/2));for(let j=j0;j<=j1;j++){const y=Y0+2*j+1,g=cl(1.15-(y-y0)/Math.max(y1-y0,1));for(let i=i0;i<=i1;i++){const q=(k*N*NY)+j*N+i,w=v*g*(1-Math.abs(i-c)/2);if(!climb){add(fs,ws,q,w);hits[q]+=w}else{const s=Math.sqrt(19.6*(y1-y0)),t=(s-Math.sqrt(Math.max(0,s*s-19.6*Math.max(0,y-y0))))/9.8;late[((slot+1+Math.min(LATE-2,Math.floor((t+wait)/TICK)))%LATE)*2*N*NY+q]+=w}}}};
 const arrive=dt=>{wait+=dt;for(let n=0;wait>=TICK&&n<LATE;n++){wait-=TICK;slot=(slot+1)%LATE;const o=slot*2*N*NY;for(let q=0;q<2*N*NY;q++){const w=late[o+q];if(w>0){late[o+q]=0;add(fs,ws,q,w);hits[q]+=w}}}if(wait>=TICK)wait=0};
 // water that comes down on the ship from above
 const land=(X,Z,v)=>{const c=(X-X0)/2,r=(Z-TZ)/1.75-.5,i=Math.floor(c),j=Math.floor(r),a=c-i,b=r-j;for(let q=0;q<4;q++){const I=i+(q&1),J=j+(q>>1);if(I>=0&&J>=0&&I<N&&J<NZ)add(ft,wt,J*N+I,v*(q&1?a:1-a)*(q>>1?b:1-b))}};
 // fine spray that the wind carries aft over the ship from a splash at X on side k. ah, across: wind over the deck in m/s, from ahead and towards starboard
 const drift=(X,k,y1,v,ah,across)=>{const reach=cl(ah/14,0,1.6)*22,to=(k?1:-1)*across,own=.55+.45*cl(.5-to/12),far=.12+.5*cl(-to/12);for(let i=0;i<N;i++){const s=X-(X0+2*i);if(s<-1||s>reach*2.2)continue;const g=v*Math.exp(-Math.max(0,s)/Math.max(reach,3));if(g<1e-5)continue;const hi=y1+.05*s;for(let j=2;j<NY;j++){const y=Y0+2*j+1;if(y>hi+3)break;const e=y<hi?1:.35;add(fs,ws,k*N*NY+j*N+i,g*own*e);add(fs,ws,(1-k)*N*NY+j*N+i,g*far*e)}for(let j=0;j<NZ;j++)add(ft,wt,j*N+i,g*((j>=NZ/2)==(k==1)?own:far)*.16)}};
 // slow part, once a picture: running off, drying, rain
 const age=dt=>{if(!(dt>0))return;arrive(dt);const air=Math.hypot(W.ax,W.az),dry=W.dry=(.35+.055*Math.min(air,20)+.8*W.sun)*(1-.75*W.mist)*(1-W.rain),kf=1-Math.exp(-dt/6.5),kfd=1-Math.exp(-dt/26),kw=dt*dry/95,kwd=dt*dry/170;
  for(let k=0;k<2;k++){const o=k*N*NY;for(let j=0;j<NY;j++)for(let i=0;i<N;i++){const q=o+j*N+i,l=fs[q]*kf;if(l>1e-6){fs[q]-=l;if(j>0){const p=q-N;fs[p]=Math.min(1,fs[p]+l*.45);if(ws[p]<fs[p])ws[p]=fs[p]}}if(ws[q]>0)ws[q]=Math.max(fs[q],ws[q]-kw*(.45+.55*ws[q]),0)}}
  for(let q=0;q<N*NZ;q++){if(ft[q]>1e-6)ft[q]-=ft[q]*kfd;if(wt[q]>0)wt[q]=Math.max(Math.min(1,ft[q]*1.6),wt[q]-kwd*(.4+.6*wt[q]),0)}
  // rain: decks fill in a minute or so and empty slowly; upright plating gets what the wind over the deck drives against it and drains at once
  const r=W.rain,on=(x,g,out)=>x+((g>0?g/(g+out):0)-x)*(1-Math.exp(-dt*(g+out)));
  W.topF=on(W.topF,r*.11,.012+.012*dry);W.topW=r>.01?Math.max(W.topW,W.topW+(1-W.topW)*(1-Math.exp(-dt*(.02+r*.3)))):Math.max(0,W.topW-kwd*(.4+.6*W.topW));W.topW=Math.max(W.topW,Math.min(1,W.topF*1.5),.3*W.mist);
  const lean=Math.min(1,air/11),ux=air>.1?W.ax/air:0,uz=air>.1?W.az/air:0,F=[-ux,ux,-uz,uz];// W.ax, az: where the air goes, in the ship's own directions (ahead, starboard)
  for(let i=0;i<4;i++){const e=r*(.10+.90*lean*Math.max(0,F[i]));rf[i]=on(rf[i],e*.3,.14);const m=r>.01?cl(e*3):0;rw[i]=m>rw[i]?rw[i]+(m-rw[i])*(1-Math.exp(-dt*(.03+e*.5))):Math.max(m,rw[i]-kw*(.45+.55*rw[i]),0);rw[i]=Math.max(rw[i],Math.min(1,rf[i]*1.4),.22*W.mist)}
  for(let k=0;k<2;k++)for(let j=0;j<NY;j++)for(let i=0;i<N;i++){const q=k*N*NY+j*N+i,p=((3+k*NY+j)*64+i)*4;d[p]=fs[q];d[p+1]=ws[q]}
  for(let j=0;j<NZ;j++)for(let i=0;i<N;i++){const p=((3+2*NY+j)*64+i)*4;d[p]=ft[j*N+i];d[p+1]=wt[j*N+i]}};
 return{data:d,fall,hits,hitAt:(k,X,y)=>hits[(k*NY+cl(Math.floor((y-Y0)/2),0,NY-1))*N+cl(Math.round((X-X0)/2),0,N-1)],run,top,sheet,side,land,drift,age,weather:W,rf,rw,fs,ws,ft,wt,
  // yl(k,i): sea level at point i of side k, in the ship's own height
  step(dt,yl){
   for(const k of[0,1])for(let i=0;i<N;i++){const y=cl(yl(k,i),-6,12);if(first){top[k][i]=sheet[k][i]=was[k][i]=mean[k][i]=pk[k][i]=y}
     const v=(y-was[k][i])/dt;was[k][i]=y;
     // exposed plating stays wet for about a quarter of a minute; the water on it runs down much faster
     top[k][i]=Math.max(y,top[k][i]+(y-.3-top[k][i])*Math.min(1,dt/13));sheet[k][i]=Math.max(y,sheet[k][i]-(.8+.3*(sheet[k][i]-y))*dt);
     // foam runs only where a crest has just stood clearly higher than the usual waterline of that spot, and is now dropping away (waves, pitch and roll all count)
     mean[k][i]+=(y-mean[k][i])*Math.min(1,dt/9);pk[k][i]=Math.max(y,pk[k][i]-.5*dt);const ex=cl((pk[k][i]-mean[k][i]-.45)/1.5);
     run[k][i]=cl(run[k][i]*Math.exp(-dt/(1.6+1.6*ex))+cl(-v-.4,0,2.5)*ex*dt*1.1);
     // the sea covers this strip of the side: soaked. A cell counts by the part of it that is under water
     for(let j=0;j<NY;j++){const c=cl((y-(Y0+2*j))/2);if(c<=0)break;const p=k*N*NY+j*N+i;if(fs[p]<c)fs[p]=c;if(ws[p]<c)ws[p]=c}
     const q=(k*64+i)*4;d[q]=y;d[q+1]=top[k][i];d[q+2]=run[k][i];d[q+3]=sheet[k][i]}
   first=false;
   for(let k=0;k<OUT.length;k++){d[(128+N+k)*4+2]=fall[k*2];d[(128+N+k)*4+3]=fall[k*2+1]}},
  at(X){return cl((X-X0)/2,0,N-1)|0}}};
if(typeof module!=='undefined'){module.exports={make,N,X0,DECK,RAIL,NY,NZ,ROWS};return}
const one=make(),tex=new THREE.DataTexture(one.data,64,ROWS,THREE.RGBAFormat,THREE.FloatType);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.needsUpdate=true;
root.WETSHIP={...one,tex,uniform:{value:tex},rain:{value:new THREE.Vector4()},rainF:{value:one.rf},rainW:{value:one.rw},NY,NZ,ROWS,deck:{value:null},film:{value:null},anchor:{value:new THREE.Vector4()},clock:{value:0},DECK,RAIL,OUT,step(dt,yl){one.step(dt,yl);},
  // once a picture: everything runs off and dries by the simulated time that has passed
  draw(dt,o){Object.assign(one.weather,o);one.age(Math.min(dt,20));const w=one.weather;root.WETSHIP.rain.value.set(w.topF,w.topW,w.rain,0);tex.needsUpdate=true}};
})(typeof window!=='undefined'?window:globalThis);
