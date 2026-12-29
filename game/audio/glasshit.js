// THE SOUND OF SPRAY ON THE BRIDGE WINDOWS, heard on the bridge only. A slap of water on thick glass: a short dull knock of the pane, a wet burst, then drops and the water that runs down.
// Every splash that really meets a pane (panes.js) asks for one; splashes of the same moment join into one louder and longer sound. Left or right by the place of the window, weaker from windows
// farther away. Calculated, not recorded; it follows the slider "Sea and hull water". Nobody has listened yet, only level and spectrum were measured (tools/audio/glasshit.js).
window.GLASSHIT=function(audio){let bufs=null,seed=51407,last=-9,sum=0,pan=0,n=0,timer=0;const r=()=>(seed=seed*16807%2147483647)/2147483647; // numbers of its own, the sea needs those of Math.random
 // size 0 a handful of drops, 1 a splash, 2 a heavy sheet
 const make=(rate,L,size,b)=>{const d=b.getChannelData(0),f0=[260,185,128][size]*(.93+r()*.14),knock=[.12,.46,.8][size],tail=[.06,.15,.26][size],wet=[.16,.30,.40][size];let l1=0,l2=0,h=0,run=0,sl=.5,p=0,p2=0,env=0;const drops=[];
  for(let k=0,m=[14,26,44][size];k<m;k++)drops.push({t:.012+Math.pow(r(),1.6)*[.16,.42,.8][size],f:420+r()*900,a:(.25+.75*r()*r())*[.32,.26,.24][size],d:.004+r()*.009});drops.sort((a,c)=>a.t-c.t);
  for(let i=0;i<L;i++){const t=i/rate,w=r()*2-1;p+=f0*(1+.18*Math.exp(-t*70))/rate;p2+=f0*2.63/rate;
   // the wet burst starts bright and grows dull
   const c=.07+.16*Math.exp(-t/.05);l1+=c*(w-l1);l2+=c*.12*(l1-l2);const burst=(l1-l2)*wet*Math.min(1,t/.004)*(Math.exp(-t/(.028+.02*size))+.16*Math.exp(-t/(.11+.05*size)));
   // water running down: soft noise that swells and ebbs
   if(!(i%900))sl=r();env+=(sl-env)*.0012;run+=.17*(w-run);h+=.03*(run-h);const flow=(run-h)*tail*(.35+env)*Math.min(1,t/.09)*Math.exp(-t/[.18,.34,.6][size]);
   d[i]+=(Math.sin(6.2832*p)*Math.exp(-t/.026)+.35*Math.sin(6.2832*p2)*Math.exp(-t/.012))*knock*Math.min(1,t/.0012)+burst+flow}
  for(const q of drops)for(let i=Math.round(q.t*rate),e=Math.min(L,i+Math.round(q.d*7*rate)),k=0,ph=0;i<e;i++,k++){const t=k/rate;ph+=q.f*(1+t*9)/rate;d[i]+=Math.sin(6.2832*ph)*Math.exp(-t/q.d)*Math.min(1,t/.0006)*q.a*.16}
  const f=Math.round(rate*.06);for(let i=0;i<f;i++)d[L-1-i]*=i/f;return b};
 const all=(c,rate)=>[0,1,2].map(size=>Array.from({length:3},()=>{const L=Math.round(rate*[.5,1.05,1.9][size]);return make(rate,L,size,c.createBuffer(1,L,rate))}));
 const play=()=>{timer=0;const c=audio.ctx,g=audio.graph,k=Math.min(1,sum),side=pan/sum;sum=pan=0;if(!c||!g||c.state!=='running')return;bufs=bufs||all(c,c.sampleRate);const s=c.createBufferSource(),a=c.createGain(),p=c.createStereoPanner(),L=bufs[k<.22?0:k<.62?1:2];
  s.buffer=L[n=(n+1+(r()*2|0))%3];s.playbackRate.value=.9+r()*.2;a.gain.value=.085*(.10+.90*Math.pow(k,.9))*(.85+.3*r());p.pan.value=Math.max(-.8,Math.min(.8,side*.75));s.connect(a);a.connect(p);p.connect(g.icat.ocean);s.start();s.onended=()=>p.disconnect()};
 // k strength 0..1, side -1 port to 1 starboard of the direction of view, far metres from the listener. Within 50 ms splashes add up; not more than about 11 sounds a second
 const hit=(k,side,far)=>{const v=k*.62/(1+far*far*.05);sum+=v;pan+=side*v;if(!timer){const t=performance.now(),w=Math.max(50,90-(t-last));last=t+w;timer=setTimeout(play,w)}};hit.make=all;return hit};
