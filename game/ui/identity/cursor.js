// THE CURSOR. Drawn here as lines, once for the pixel density of the screen, and then handed to the browser as a real mouse cursor.
// The computer itself moves it, not the game: so it sits exactly on the pointer, never trails behind and costs no picture time, even when the game
// stutters. Where a cursor picture cannot be made, theme.css falls back to the ordinary one, so there is always something to see.
(()=>{const S=32,INK='#e8f5fb',ACC='#6cc5e2',HIGH='#b4e6f5',DARK='rgba(4,12,20,.9)',FILL='#0b1d2b',C=16;
 // every line is drawn twice: a dark, wider one below for bright backgrounds, then the light one
 const line=(c,col,w,f)=>{for(const[k,s]of[[w+1.7,DARK],[w,col]]){c.lineWidth=k;c.strokeStyle=s;c.beginPath();f(c);c.stroke()}};
 const path=(...p)=>c=>{for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]):c.moveTo(p[0],p[1])};
 const dot=(c,x,y,r,col)=>{c.fillStyle=DARK;c.beginPath();c.arc(x,y,r+.9,0,7);c.fill();c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
 // the pointer: a slim dart whose tip is the exact place, with a reference point in it
 const dart=(c,fill,edge,mark)=>{const f=c=>{c.moveTo(3,3);c.lineTo(8.6,20.4);c.lineTo(11.7,11.7);c.lineTo(20.4,8.6);c.closePath()};c.lineWidth=3;c.strokeStyle=DARK;c.beginPath();f(c);c.stroke();c.fillStyle=fill;c.beginPath();f(c);c.fill();c.lineWidth=1.15;c.strokeStyle=edge;c.stroke();
  if(mark){c.fillStyle=mark;c.beginPath();c.arc(8.5,8.5,1.25,0,7);c.fill()}};
 const corner=(c,x,y,l,col)=>line(c,col,1.3,path(x,y-l,x,y,x-l,y));
 const chevrons=(c,r,h,col,dirs)=>{for(const a of dirs){const X=Math.cos(a),Y=Math.sin(a);line(c,col,1.4,path(C+X*(r-h)-Y*h,C+Y*(r-h)+X*h,C+X*r,C+Y*r,C+X*(r-h)+Y*h,C+Y*(r-h)-X*h))}};
 const Q=Math.PI/2,ALL=[0,Q,2*Q,3*Q];
 const resize=a=>c=>{const X=Math.cos(a),Y=Math.sin(a);chevrons(c,12,3.6,INK,[a,a+2*Q]);line(c,ACC,1.2,path(C-X*8,C-Y*8,C-X*3.2,C-Y*3.2));line(c,ACC,1.2,path(C+X*3.2,C+Y*3.2,C+X*8,C+Y*8));dot(c,C,C,1.2,INK)};
 // name: [exact place x, y, what to use if this fails, drawing]
 const LIST={
  base:[3,3,'default',c=>{line(c,ACC,1.3,path(14.6,14.6,17.6,17.6));dart(c,FILL,INK,ACC)}],
  use:[3,3,'pointer',c=>{corner(c,21.5,21.5,6,HIGH);dart(c,'#1d6482','#f2fbfe',HIGH)}],
  press:[3,3,'pointer',c=>{corner(c,18.8,18.8,5,ACC);dart(c,ACC,'#f2fbfe','#0b1d2b')}],
  select:[C,C,'pointer',c=>{for(const[x,y]of[[1,1],[-1,1],[-1,-1],[1,-1]])line(c,HIGH,1.4,path(C+x*9,C+y*4.6,C+x*9,C+y*9,C+x*4.6,C+y*9));dot(c,C,C,1.4,INK)}],
  drag:[C,C,'grab',c=>{chevrons(c,12,3,INK,ALL);dot(c,C,C,1.5,ACC)}],
  hold:[C,C,'grabbing',c=>{chevrons(c,9.5,3,HIGH,ALL);dot(c,C,C,2.2,ACC)}],
  exact:[C,C,'crosshair',c=>{for(const a of ALL)line(c,INK,1.2,c=>c.arc(C,C,7.5,a+.32,a+Q-.32));dot(c,C,C,1.2,ACC)}],
  // one drawing on the chart: the measuring cross, and beside it the sign of the tool that is ready
  ...Object.fromEntries(Object.entries({ruler:c=>{line(c,HIGH,1.3,path(22,29,29,22));line(c,HIGH,1.3,path(20.6,27.6,23.4,30.4));line(c,HIGH,1.3,path(27.6,20.6,30.4,23.4))},marker:c=>{line(c,HIGH,1.3,c=>{c.moveTo(25.5,30.5);c.lineTo(22.7,26);c.arc(25.5,24.2,3.3,Math.PI*.82,Math.PI*.18);c.closePath()})},circle:c=>{line(c,HIGH,1.3,c=>c.arc(25.7,25.7,4.3,0,7));dot(c,25.7,25.7,.9,HIGH)},
   erase:c=>{line(c,'#f08a7c',1.4,path(22.5,22.5,29,29));line(c,'#f08a7c',1.4,path(29,22.5,22.5,29))}}).map(([k,f])=>[k,[C,C,'crosshair',c=>{for(const a of ALL)line(c,INK,1.2,path(C+Math.cos(a)*3.4,C+Math.sin(a)*3.4,C+Math.cos(a)*8.6,C+Math.sin(a)*8.6));dot(c,C,C,1.1,ACC);f(c)}]])),
  text:[C,C,'text',c=>{line(c,INK,1.3,path(C,8,C,24));line(c,INK,1.3,path(C-3.2,6.6,C,8,C+3.2,6.6));line(c,INK,1.3,path(C-3.2,25.4,C,24,C+3.2,25.4));line(c,ACC,1.3,path(C-2.2,C,C+2.2,C))}],
  ew:[C,C,'ew-resize',resize(0)],ns:[C,C,'ns-resize',resize(Q)],nwse:[C,C,'nwse-resize',resize(Q/2)],nesw:[C,C,'nesw-resize',resize(-Q/2)],
  off:[3,3,'not-allowed',c=>{line(c,'#7d8f9b',1.3,path(15.2,19.6,21.2,19.6));dart(c,'#17222b','#8798a4')}]};
 const paint=(name,d)=>{const e=document.createElement('canvas');e.width=e.height=Math.floor(S*d);const c=e.getContext('2d');c.scale(e.width/S,e.width/S);c.lineCap='round';c.lineJoin='round';LIST[name][3](c);return e};
 const make=()=>{const d=Math.max(1,Math.min(4,devicePixelRatio||1)),root=document.documentElement.style;
  for(const k in LIST)try{const[x,y,plain]=LIST[k],u=paint(k,d).toDataURL('image/png');if(u.length<200)throw 0;const v=`image-set(url("${u}") ${d}x) ${x} ${y}, ${plain}`;if(CSS.supports('cursor',v))root.setProperty('--cursor-'+k,v)}catch(_){}
  // another screen or another scaling: draw them again for it
  matchMedia(`(resolution:${devicePixelRatio}dppx)`).addEventListener('change',make,{once:true})};
 make();window.CURSOR={LIST,paint};
 // a click on something that can be used answers with one short ring
 const ring=document.createElement('div');ring.className='pulse';document.body.appendChild(ring);
 addEventListener('pointerdown',e=>{if(e.button||e.pointerType==='touch'||!ring.animate||!(e.target.closest&&e.target.closest(LOOKS.usable)))return;
  ring.style.left=e.clientX+'px';ring.style.top=e.clientY+'px';ring.getAnimations().forEach(a=>a.cancel());ring.animate([{opacity:.75,transform:'scale(.35)'},{opacity:0,transform:'scale(1)'}],{duration:190,easing:'cubic-bezier(.2,.7,.3,1)'})},{capture:true,passive:true})})();
