// COMPASS at the top centre. The middle is where the camera looks; the small hull below the line is where the ship's bow points, the amber diamond is the
// ordered course (the same colour as on the chart). It is drawn as the front of a turning drum: marks run closer together and fade towards the sides.
// The line under the marks shows the seven colours of the sea, one part for each seventh of the horizon, so a direction can be recognised without reading.
// Reads only; drawn again only when something in it has moved.
window.COMPASS=function(){const D=Math.PI/180,H=44,cv=document.createElement('canvas'),c=cv.getContext('2d');cv.id='compass';cv.setAttribute('role','img');cv.setAttribute('aria-label','Compass');document.body.appendChild(cv);
 const SEA=[[168,232,214],[112,214,204],[72,190,204],[56,156,204],[56,120,190],[62,92,168],[92,196,178]],NAME={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'};
 const wrap=a=>((a%360)+540)%360-180,mod=a=>(a%360+360)%360,p3=v=>String(Math.round(mod(v))%360).padStart(3,'0');
 let W=0,dpr=0,was='',on=true,at=null,hull=null,course=null,speed=0,down=false,wide=0;
 const size=()=>{const inset=UI.inset()[0],w=Math.round(Math.max(150,Math.min(600,innerWidth-2*(inset+76)))),d=devicePixelRatio||1;if(w===W&&d===dpr)return;W=w;dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(H*d);cv.style.width=w+'px';cv.style.marginLeft=-w/2+'px';was=''};
 // colour of the sea line for a direction, flowing from one to the next
 const hue=b=>{const v=mod(b)/360*7,i=Math.floor(v)%7,f=v-Math.floor(v),k=f*f*(3-2*f),p=SEA[i],q=SEA[(i+1)%7];return p.map((a,j)=>Math.round(a+(q[j]-a)*k)).join()};
 const draw=()=>{const R=W/2-10,X=a=>W/2+Math.sin(a*D)*R,a0=80,y=25;c.setTransform(cv.width/W,0,0,cv.height/H,0,0);c.clearRect(0,0,W,H);
  // a soft shade instead of a box, so that it can be read on bright clouds
  const g=c.createLinearGradient(0,0,W,0);for(const[s,a]of[[0,0],[.14,.42],[.5,.62],[.86,.42],[1,0]])g.addColorStop(s,`rgba(6,15,24,${a})`);c.fillStyle=g;c.fillRect(0,0,W,H);{const v=c.createLinearGradient(0,0,0,H);for(const[s,a]of[[0,.55],[.25,1],[.62,1],[1,0]])v.addColorStop(s,`rgba(0,0,0,${a})`);c.globalCompositeOperation='destination-in';c.fillStyle=v;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}
  const write=(s,x,y)=>{c.lineWidth=2.4;c.lineJoin='round';c.strokeStyle='rgba(5,14,23,.6)';c.strokeText(s,x,y);c.fillText(s,x,y)};
  c.textAlign='center';c.textBaseline='alphabetic';c.lineCap='butt';
  // sea line
  for(let a=-a0;a<a0;a+=4){const x=X(a),k=Math.cos((a+2)*D);c.fillStyle=`rgba(${hue(at+a+2)},${(.25+.75*k)*Math.min(1,(a0-Math.abs(a+2))/14)})`;c.fillRect(x,y,X(a+4)-x+.4,1.6)}
  for(let b=Math.ceil((at-a0)/5)*5;b<=at+a0;b+=5){const a=b-at,k=Math.min(1,Math.cos(a*D)*1.7)*Math.min(1,(a0-Math.abs(a))/16),x=X(a),m=mod(b),name=NAME[m],l=name?7:m%15===0?5.5:3;if(k<=0)continue;
   c.globalAlpha=k*(m%15===0?1:.55);c.fillStyle=LOOKS.ink;c.fillRect(x-.55,y-1.5-l,1.1,l);
   // the number in the middle has its own place: signs passing behind it fade
   const clear=Math.min(1,Math.max(0,(Math.abs(x-W/2)-27)/14));if(clear&&(name||m%30===0)&&(R>150||m%45===0)){c.globalAlpha=k*clear;const main=name&&name.length===1;c.font=main?'600 13px "SSC Sans","Segoe UI",sans-serif':name?'500 10px "SSC Sans","Segoe UI",sans-serif':'10px "SSC Mono",Consolas,monospace';c.fillStyle=main?'#f1f8fb':name?LOOKS.accent:'#c3d2dc';write(name||String(m).padStart(3,'0'),x,12.5)}}
  c.globalAlpha=1;
  // place of a mark: at the edge, as an arrow, when its direction is out of sight
  const out_=b=>{const a=wrap(b-at);return Math.abs(a)>a0-6?Math.sign(a)||1:0},mark=(b,f,in_=0)=>{const a=wrap(b-at),out=Math.abs(a)>a0-6,s=Math.sign(a)||1;c.save();c.translate(out?W/2+s*(X(a0-6)-W/2-in_):X(a),y+4);if(out){c.beginPath();c.moveTo(s*5,5);c.lineTo(-s*1.5,1);c.lineTo(-s*1.5,9);c.closePath()}else f();c.fill();c.lineWidth=.9;c.strokeStyle='rgba(4,12,20,.9)';c.stroke();c.restore()};
  // ordered course, then the hull seen from above with its bow on the line
  if(course!==null){c.fillStyle='#ffb347';mark(course,()=>{c.beginPath();c.moveTo(0,0);c.lineTo(4,4.5);c.lineTo(0,9);c.lineTo(-4,4.5);c.closePath()})}
  if(hull!==null){c.fillStyle='#f1f8fb';mark(hull,()=>{c.beginPath();c.moveTo(0,-.5);c.quadraticCurveTo(3.4,4,3.1,12.5);c.lineTo(-3.1,12.5);c.quadraticCurveTo(-3.4,4,0,-.5);c.closePath()},course!==null&&out_(course)&&out_(course)===out_(hull)?11:0)}
  // the direction of view
  c.fillStyle='#f1f8fb';c.font='600 15px "SSC Mono",Consolas,monospace';write(p3(at),W/2,14);c.fillStyle=LOOKS.accent;c.beginPath();c.moveTo(W/2-4,17);c.lineTo(W/2+4,17);c.lineTo(W/2,y-.5);c.closePath();c.fill()};
 document.fonts.load('600 15px "SSC Mono"').then(()=>was='');
 return{el:cv,get view(){return at},
  // view: direction of the camera, heading: of the ship, order: ordered course or null, all in degrees from true north; low: another bar stands at the top
  update(dt,view,heading,order,show,low){if(show!==on){on=show;cv.classList.toggle('off',!on)}if(low!==down||innerWidth!==wide){down=low;wide=innerWidth;const bar=low&&document.getElementById('fc');cv.style.transform=bar?`translateY(${bar.offsetHeight+6}px)`:''}if(!on){at=null;return}size();
   // a spring without overshoot: starts and stops softly and is never more than a moment behind; a jump of the camera is followed at once in the shorter way round
   if(at===null){at=view;speed=0}else{const w=22,e=wrap(at-view),q=(speed+w*e)*dt,x=Math.exp(-w*dt);speed=(speed-w*q)*x;at=mod(view+(e+q)*x)}
   hull=heading;if(order===null)course=null;else course=course===null?order:mod(course+wrap(order-course)*(1-Math.exp(-dt*8)));
   const key=[at.toFixed(2),hull.toFixed(1),course===null?'':course.toFixed(1),W,dpr].join();if(key!==was){was=key;draw()}}}};
