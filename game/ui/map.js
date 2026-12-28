// Tactical map. Reads simulation state from the 3D loop; holds no vessel position of its own.
(function(root){
const G=root.Geo||require('../core/geo.js'),NM=G.NM,wrap=a=>(a%360+360)%360,D=Math.PI/180;
const track=(hdg,kn,set,drift)=>{const e=Math.sin(hdg*D)*kn+Math.sin(set*D)*drift,n=Math.cos(hdg*D)*kn+Math.cos(set*D)*drift;return{e,n,sog:Math.hypot(e,n),cog:wrap(Math.atan2(e,n)/D)}};
const source=t=>t===null?'source unknown (no TID)':t===0?'land':t>=10&&t<=17?'from measured data':t>=40&&t<=48?'MODELLED, not surveyed':'source unknown';
function keel(grid,tid,g,draft){const z=grid?grid.elevation(g.lat,g.lon):null;if(z===null)return{text:'NO DATA'};
 if(z>=0)return{text:'LAND in grid',warn:1};const t=tid?tid.nearest(g.lat,g.lon):null,c=-z-draft;
 return{depth:-z,clear:c,warn:c<10,text:'≈'+Math.round(c)+' m',note:'interpolated · '+source(t)}}
// marching squares: line segments where the field crosses level L
function contour(W,H,val,L,out){for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],v=c.map(p=>val(...p));if(v.some(q=>q===null))continue;
 const p=[];for(let k=0;k<4;k++){const a=v[k],b=v[(k+1)%4];if((a<L)!==(b<L)){const f=(L-a)/(b-a),P=c[k],Q=c[(k+1)%4];p.push([P[0]+(Q[0]-P[0])*f,P[1]+(Q[1]-P[1])*f])}}
 for(let k=0;k+1<p.length;k+=2)out.push(p[k],p[k+1])}return out}
if(typeof module!=='undefined'){module.exports={track,keel,contour,source};return}

const NAV=root.NAV={open:false,cmd:null,set:0,drift:0,grid:null,tid:null,track,keel};
const el=document.createElement('div');el.id='map';
el.innerHTML=`<canvas></canvas><div class="box" id="mi"></div>`;
document.head.insertAdjacentHTML('beforeend','<style>#map{position:fixed;inset:0;z-index:5;overflow:hidden;background:#06131f}#map canvas{touch-action:none}#mi{left:10px;top:10px;white-space:pre}</style>');
document.body.appendChild(el);
const $=i=>document.getElementById(i),cv=el.querySelector('canvas'),c=cv.getContext('2d',{alpha:false});
// W, H: size on the page, k: points of the screen for one of them. ppm: scale now (page points for one metre), goal: the scale it glides to.
let W=0,H=0,foot=0,k=1,ppm=.02,goal=.02,anchor=null,pan={e:0,n:0},gap={e:0,n:0},vel={e:0,n:0},follow=true,wps=[],sel=-1,go=false,loop=false,leg=0,rev=0,near=1e9,wait=0,pace=0,mine=false,lit=0,mouse=null,own=null,down=null,shade=null,lines=[],coast=[],deep=new Map();
const loc=(e,n)=>[W/2+(e-pan.e)*ppm,H/2-(n-pan.n)*ppm];
const unloc=(x,y)=>({e:pan.e+(x-W/2)/ppm,n:pan.n-(y-H/2)/ppm});
// sim metres (from start point) <-> map metres (from area centre), via latitude/longitude
const geo=p=>G.localToGeo(p.e,p.n),brgd=(a,b)=>{const r=G.inverse(a,b);return String(Math.round(r.brg)%360).padStart(3,'0')+'°T  '+r.nm.toFixed(2)+' nmi'};
// at: the point that keeps its place while zooming; the ship, when the chart follows her
const zoom=(f,at)=>{goal=Math.max(.001,Math.min(1,goal*f));anchor=at||null};
const free=()=>{if(follow){follow=false;gap.e=gap.n=0}},home=()=>{if(!follow&&own){follow=true;gap={e:pan.e-own.m.e,n:pan.n-own.m.n};vel.e=vel.n=0}};
// THE ROUTE. Right click: a new route to that place. Shift and right click: one more place at its end. The helmsman steers from one to the next. At the last
// one the engines are ordered to All Stop (NAV.arrived, index.html); the ship loses way by herself and keeps the course she has then.
// Rudder or course ordered by hand stop him; the route stays on the chart, and Enter or a new place lets him go on.
// Loop: after the last place comes the first again, without end. leg: the place she steers to now; always the first one unless the route is a loop.
const fresh=()=>{rev++;near=1e9;wait=0},
 drop=i=>{if(down&&down.i>=0){if(down.i===i)down=null;else if(down.i>i)down.i--}wps.splice(i,1);if(i===sel)sel=-1;else if(i<sel)sel--;if(i<leg)leg--;if(leg>=wps.length)leg=0;if(wps.length<2)loop=false;if(!wps.length)go=false;fresh()},
 circle=v=>{if(v===loop||v&&wps.length<2)return;loop=v;if(!v){const n=leg;leg=0;for(let i=0;i<n;i++)drop(0)}else go=true;rev++},
 steer=sdt=>{if(!go||!wps.length||down&&down.moved&&down.i===leg)return;const r=G.inverse(own.g,wps[leg]);NAV.cmd=r.brg;near=Math.min(near,r.m);if(r.m<500&&own.sog>1)wait+=sdt;
  // reached: close by, or passed as near as the turning circle allows, or circled for four minutes
  if(r.m<180||near<450&&r.m>near+60||wait>240)if(loop){leg=(leg+1)%wps.length;fresh()}else{const end=wps.length===1;drop(0);if(end){NAV.cmd=own.sog>1?own.cog:own.hdg;if(NAV.arrived)NAV.arrived()}}};
// times of arrival at all places: the way along the route at the speed over the ground, evened out over some seconds. Local or Zulu, like the clock
const arrivals=()=>{const L=[];let m=0,a=own.g;for(let j=0;j<wps.length;j++){const i=(leg+j)%wps.length;m+=G.inverse(a,wps[i]).m;a=wps[i];L[i]=pace<.5?'--':UI.stamp(m/(pace*.5144)*1000)}return L};
NAV.pick=()=>{mine=true;sel=-1};
NAV.mark=(g,add)=>{if(!add){wps=[];sel=-1;leg=0;loop=false}wps.push(g);if(wps.length===1)fresh();rev++;go=true};
NAV.order=v=>{NAV.cmd=v;go=false};NAV.manual=()=>NAV.order(null);
addEventListener('keydown',e=>{const on=s=>e.target.matches&&e.target.matches(s);if(on('input:not([type=range]):not([type=checkbox]),select,textarea'))return;if(e.key==='Delete'&&sel>=0)drop(sel);else if(e.key==='Delete'&&grab){erase(grab.d)}else if(e.key==='Enter'&&wps.length&&!go&&!on('button,summary,input'))go=true});
function build(){front=null;deep.clear();const g=NAV.grid,h=g.header,W=h.ncols,H=h.nrows,d=h.cellsize;
 const x0=h.xllcorner!==undefined?h.xllcorner+d/2:h.xllcenter,y0=h.yllcorner!==undefined?h.yllcorner+d/2:h.yllcenter;
 const val=(i,j)=>g.elevation(y0+Math.min(j,H-1.001)*d,x0+Math.min(i,W-1.001)*d);
 {const C=root.COASTS||{};coast=Object.entries(C).flatMap(([key,L])=>L.map(p=>({key,p}))).map(({key,p})=>{const o=[];let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){const g=G.toGeo(p[i],p[i+1]),q=G.toLocal(g.lat,g.lon);o.push(q.e,q.n);a=Math.min(a,q.e);b=Math.min(b,q.n);c=Math.max(c,q.e);d=Math.max(d,q.n)}return{key,p:o,a,b,c,d}})}
 lines=[-10,-20,-50,-200,-1000,-2000].map(L=>({L,p:contour(W,H,val,L,[]).map(([i,j])=>G.toLocal(y0+j*d,x0+i*d))})).map(({L,p})=>{
  // pieces of 64 strokes with the box around them, so a piece outside the chart is skipped as a whole
  const parts=[];for(let i=0;i<p.length;i+=128){const q=p.slice(i,i+128),e=q.map(a=>a.e),n=q.map(a=>a.n),xy=new Float64Array(q.length*2);q.forEach((a,k)=>{xy[k*2]=a.e;xy[k*2+1]=a.n});parts.push({xy,a:Math.min(...e),b:Math.min(...n),c:Math.max(...e),d:Math.max(...n)})}return{L,parts}});
 const N=900,half=G.AREA.sizeNm*NM/2,o=document.createElement('canvas');o.width=o.height=N;const k=o.getContext('2d'),im=k.createImageData(N,N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=geo({e:-half+(x+.5)/N*2*half,n:half-(y+.5)/N*2*half}),z=g.elevation(q.lat,q.lon);if(z===null)continue;
  const R=[[0,70,150,145],[20,36,112,128],[60,24,82,108],[300,16,54,86],[1000,11,37,62],[4000,5,19,36]];let col;
  if(z>=0){col=[74,154,148]} // the coarse grid takes reefs for land here: real land is drawn from the measured shorelines (coasts.js)
  else{let i=1;while(i<R.length-1&&-z>R[i][0])i++;const a=R[i-1],b=R[i],f=Math.min(1,(-z-a[0])/(b[0]-a[0]));col=[1,2,3].map(k=>a[k]+(b[k]-a[k])*f)}
  const w=geo({e:-half+(x+1.5)/N*2*half,n:half-(y-.5)/N*2*half}),z2=g.elevation(w.lat,w.lon),lit=z2===null?1:Math.max(.65,Math.min(1.4,1+(z-z2)/700));
  im.data.set([col[0]*lit,col[1]*lit,col[2]*lit,255],(y*N+x)*4)}
 k.putImageData(im,0,0);shade={o,half}}
cv.onwheel=e=>{e.preventDefault();const y=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);zoom(Math.exp(-Math.max(-.5,Math.min(.5,y*.0018))),[e.offsetX,e.offsetY])};
// left: move the chart, choose a sign; right: route; middle, or two clicks: back to the ship. The small chart can be moved too
cv.onpointerdown=e=>{if(shut)return;if(e.button===1){e.preventDefault();home();return}if(e.button||!own)return;if(tool){mouse=[e.offsetX,e.offsetY];cv.setPointerCapture(e.pointerId);drawing.down();return}down={x:e.clientX,y:e.clientY,at:unloc(e.offsetX,e.offsetY),i:hit(e.offsetX,e.offsetY),moved:false};down.h=down.i<0?grip(e.offsetX,e.offsetY):null;vel.e=vel.n=0;cv.setPointerCapture(e.pointerId)};
cv.onmousedown=e=>{if(e.button===1)e.preventDefault()};
cv.oncontextmenu=e=>{e.preventDefault();if(tool){take(tool);return}if(shut||!own){shut=false;return}const i=hit(e.offsetX,e.offsetY);if(i>=0)menu(i,e.clientX,e.clientY);else NAV.mark(geo(unloc(e.offsetX,e.offsetY)),e.shiftKey)};
cv.ondblclick=e=>{if(NAV.open&&!tool&&!own_(e.offsetX,e.offsetY)&&!grip(e.offsetX,e.offsetY))home()};
cv.onpointermove=e=>{mouse=[e.offsetX,e.offsetY];if(tool&&own){drawing.move();return}if(!down)return;
 if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down.moved=true;if(down.h){grab=down.h;sel=-1;ink++}else if(down.i<0){down.at=unloc(...mouse);free()}else{sel=down.i;if(NAV.open)mine=false}el.classList.add('moving')}
 if(down.h&&down.moved)drawing.pull(down.h)};
cv.onpointerleave=()=>{if(!NAV.open)mouse=null};
cv.onpointercancel=()=>{down=pen=held=null;ink++;el.classList.remove('moving')};
// the ship or a waypoint under the mouse: the cursor shows that it can be chosen
const over=()=>{const v=tool?aim||held?'wpt':'':!down&&mouse&&own&&(own_(...mouse)||grip(...mouse))?'wpt':'';if(v!==over.was)el.dataset.over=over.was=v};
const hit=(x,y)=>wps.findIndex(w=>{const q=P(w);return Math.hypot(q[0]-x,q[1]-y)<12}),own_=(x,y)=>onShip(x,y)||hit(x,y)>=0;
const onShip=(x,y)=>{const q=loc(own.m.e,own.m.n);return Math.hypot(q[0]-x,q[1]-y)<15};
// a click chooses a waypoint or the ship, or lets go. It never changes between the chart and the 3D picture: only Tab and its button do
cv.onpointerup=e=>{if(e.button)return;if(tool&&own){mouse=[e.offsetX,e.offsetY];drawing.up();return}const d=down;down=null;el.classList.remove('moving');if(held){held=null;ink++}if(!d||d.moved)return;const i=hit(e.offsetX,e.offsetY),s=i<0&&onShip(e.offsetX,e.offsetY);
 if(d.h&&!s){const g=grab;grab=g&&g.d===d.h.d&&g.k===d.h.k?null:d.h;sel=-1;if(NAV.open)mine=false;ink++;return}if(grab){grab=null;ink++}
 if(i>=0){sel=i===sel?-1:i;if(NAV.open)mine=false}else{sel=-1;mine=s&&!mine}};
// THE LIST of a waypoint, by right click. One line for each thing that can be done: [name, title, is it on, can it be used, what it does]
const LIST=[['loop','Loop',()=>loop,()=>wps.length>1,()=>circle(!loop)]],MENU=document.createElement('div');MENU.id='wpmenu';MENU.className='box';MENU.setAttribute('role','menu');
let shut=false;const close=()=>MENU.remove();
const menu=(i,x,y)=>{sel=i;if(NAV.open)mine=false;MENU.replaceChildren(...LIST.map(([k,t,on,can,act])=>{const b=document.createElement('button');b.type='button';b.dataset.w=k;b.textContent=t;b.setAttribute('role','menuitemcheckbox');b.setAttribute('aria-checked',on());b.setAttribute('aria-disabled',!can());b.onclick=()=>{if(!can())return;act();b.setAttribute('aria-checked',on());close()};return b}));
 document.body.appendChild(MENU);MENU.style.left=Math.max(8,Math.min(innerWidth-MENU.offsetWidth-8,x+6))+'px';MENU.style.top=Math.max(8,Math.min(innerHeight-MENU.offsetHeight-8,y+6))+'px'};
// a click beside the open list only closes it
addEventListener('pointerdown',e=>{shut=MENU.isConnected&&!MENU.contains(e.target);if(shut)close()},true);addEventListener('keydown',e=>{if(MENU.isConnected&&['Escape','Tab','Backspace','Delete'].includes(e.key))close()},true);addEventListener('blur',close);addEventListener('resize',close);addEventListener('wheel',close,{capture:true,passive:true});
MENU.oncontextmenu=e=>e.preventDefault();
const P=g=>{const p=G.toLocal(g.lat,g.lon);return loc(p.e,p.n)};
// DRAWING ON THE CHART. A tool is chosen in the bar below the chart, lights up, and is good for ONE drawing: then it goes out by itself. Ruler and circle: click at both
// ends (or press, pull, let go). Marker: one click. Erase: one click on what shall go. Escape or a right click puts the tool away; Escape first drops an unfinished drawing.
// UNITS. Close to a ship an end jumps to her middle and stays with her from then on. NAV.units gives all ships on the chart as {id, g}: today only ownship, contacts can be added there.
// The points of other drawings catch an end in the same way: it joins that point and moves along with it, {to: {d, k}}. If that drawing goes, the end stays where it was.
// The ends of rulers, the middle and rim of circles and the markers can be moved later with the mouse, or chosen by a click and removed with Delete.
// items: {kind, a, b, n}. An end is a place {lat, lon}, a ship {unit}, or, for the rim of a circle, a distance from its middle {de, dn} in metres: so a circle keeps its size when its middle moves.
// pen: what is being drawn now. aim: the drawing under the eraser. held: the ship an end would lock on. grab: the chosen point {d, k}, k is 'a' or 'b'.
let tool=null,items=[],pen=null,aim=null,held=null,grab=null,ink=0;
const BAR=document.createElement('div'),ICON={ruler:'<path d="M2.5 11 11 2.5l2.5 2.5L5 13.5z"/><path d="M5 8.5l1.3 1.3M7 6.5l1.3 1.3M9 4.5l1.3 1.3"/>',marker:'<path d="M8 14C5 10.3 3.7 8.4 3.7 6.3a4.3 4.3 0 0 1 8.6 0C12.3 8.4 11 10.3 8 14z"/><circle cx="8" cy="6.3" r="1.4"/>',
 circle:'<circle cx="8" cy="8" r="5.7"/><path d="M8 8h5.7"/><circle cx="8" cy="8" r=".6"/>',erase:'<path d="M6 13 2.8 9.8 9.5 3.1l3.7 3.7L7 13z"/><path d="M6 6.6l3.7 3.7M6 13h7.5"/>',lock:'<circle cx="8" cy="8" r="4"/><path d="M8 1.8V6M8 10v4.2M1.8 8H6M10 8h4.2"/>'};
BAR.id='pen';BAR.className='box';BAR.setAttribute('role','toolbar');BAR.setAttribute('aria-label','Chart tools');
BAR.innerHTML=[['ruler','Ruler'],['marker','Marker'],['circle','Circle'],['erase','Erase'],['lock','Ownship']].map(([k,t])=>`<button type="button" data-t="${k}" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true">${ICON[k]}</svg><span>${t}</span></button>`).join('');document.body.appendChild(BAR);
const press=(k,v)=>{const b=BAR.querySelector(`[data-t=${k}]`);if(b.classList.contains('on')!==v){b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)}},
 take=k=>{tool=tool===k?null:k;pen=aim=held=grab=null;ink++;for(const t of['ruler','marker','circle','erase'])press(t,t===tool);if(tool)el.dataset.tool=tool;else delete el.dataset.tool},
 G_=(p,d)=>{if(p.to){if(items.includes(p.to.d)){const g=G_(p.to.d[p.to.k],p.to.d);p.lat=g.lat;p.lon=g.lon}return p}if(p.unit){const u=NAV.units().find(u=>u.id===p.unit);if(u){p.lat=u.g.lat;p.lon=u.g.lon}return p}if(p.de===undefined)return p;const m=G_(d.a,d),q=G.toLocal(m.lat,m.lon);return geo({e:q.e+p.de,n:q.n+p.dn})}, // where an end is now; a ship that has gone leaves it where she was last
 // does drawing d hang on drawing e, directly or through others? Then e must not be joined to d
 leans=(d,e)=>!!e&&(d===e||[d.a,d.b].some(p=>p&&p.to&&leans(p.to.d,e))),
 near_=(x,y)=>{for(const u of NAV.units()){const q=P(u.g);if(Math.hypot(q[0]-x,q[1]-y)<17)return u.id}
  let best=null,m=13;for(const d of items){if(leans(d,down&&down.h?down.h.d:null))continue;for(const k of['a','b']){if(!d[k]||d[k].to||d[k].unit)continue;const q=P(G_(d[k],d)),l=Math.hypot(q[0]-x,q[1]-y);if(l<m){m=l;best={d,k}}}}return best},
 same=(a,b)=>a===b||!!a&&!!b&&!!a.d&&a.d===b.d&&a.k===b.k,
 lock=()=>{const u=near_(...mouse);if(!same(u,held)){held=u;ink++}return u},
 here=()=>{const u=lock();return u?u.d?{to:u}:{unit:u}:geo(unloc(...mouse))},
 rim=d=>{const p=here();if(d.kind!=='circle'||p.unit||p.to)return p;const m=G_(d.a,d),q=G.toLocal(m.lat,m.lon),r=unloc(...mouse);return{de:r.e-q.e,dn:r.n-q.n}},
 long=d=>G.inverse(G_(d.a,d),G_(d.b,d)).m*ppm>4,done=()=>{pen=null;ink++;take(tool)},erase=d=>{items.splice(items.indexOf(d),1);aim=grab=null;ink++;NAV.drawn--},
 finish=()=>{if(!long(pen))return false;items.push(pen);NAV.drawn++;done();return true},
 // distance in points from the mouse to a drawing
 off=(d,x,y)=>{const a=P(G_(d.a,d)),q=Math.hypot(x-a[0],y-a[1]);if(d.kind==='marker')return Math.min(q,Math.hypot(x-a[0],y-a[1]+11))-6;const b=P(G_(d.b,d)),u=b[0]-a[0],v=b[1]-a[1];if(d.kind==='circle')return Math.min(q,Math.abs(q-Math.hypot(u,v)));const t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/(u*u+v*v||1)));return Math.hypot(x-a[0]-u*t,y-a[1]-v*t)},
 find=()=>{let best=null,m=9;for(const d of items){const q=off(d,...mouse);if(q<m){m=q;best=d}}return best},
 // the point of a drawing under the mouse; free ends come before one that lies on a ship
 grip=(x,y)=>{let best=null,m=10;for(const d of items)for(const k of['b','a']){if(!d[k])continue;const p=P(G_(d[k],d)),q=d.kind==='marker'?off(d,x,y):Math.hypot(p[0]-x,p[1]-y)+(d[k].unit||d[k].to?4:0);if(q<m){m=q;best={d,k}}}return best};
NAV.units=()=>own?[{id:'own',g:own.g}]:[];
NAV.drawn=0;
for(const b of BAR.children)b.onclick=()=>{if(b.dataset.t==='lock')follow?free():home();else take(b.dataset.t);b.blur()};
BAR.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{if(e.key!=='Escape'||!tool||shut||e.target.matches&&e.target.matches('input,select'))return;if(pen){pen=null;ink++}else take(tool)});
const drawing={down(){if(tool==='erase'){const d=find();if(d){erase(d);done()}}else if(tool==='marker'){let n=1;while(items.some(d=>d.n===n))n++;items.push({kind:tool,a:here(),n});NAV.drawn++;done()}else if(pen){pen.b=rim(pen);pen.last=true}else{pen={kind:tool,a:here(),x:mouse[0],y:mouse[1]};pen.b=rim(pen);ink++}},
 move(){if(tool==='erase'){const d=find();if(d!==aim){aim=d;ink++}return}lock();if(pen){pen.b=rim(pen);ink++}},
 up(){if(!pen)return;pen.b=rim(pen);if(pen.last||Math.hypot(mouse[0]-pen.x,mouse[1]-pen.y)>5){if(!finish())pen.last=false}},
 // a point of a finished drawing in the hand. Both ends on the same place would be no drawing: then it stays as it was
 pull({d,k}){const old=d[k];d[k]=k==='b'?rim(d):here();if(d.b&&!long(d))d[k]=old;ink++}};
const knob=(p,d,k)=>{const on=grab&&grab.d===d&&grab.k===k,lk=d[k].unit||d[k].to;if(held&&held.d===d&&held.k===k){c.fillStyle='rgba(180,230,245,.28)';c.beginPath();c.arc(...p,11,0,7);c.fill()}c.fillStyle=on?LOOKS.chosen:'#071521';c.strokeStyle=on?LOOKS.chosen:lk?'#b4e6f5':'#dfeaf0';c.lineWidth=1.4;c.beginPath();c.arc(...p,on?4.2:3.1,0,7);c.fill();c.stroke()};
const label=(t,x,y,col)=>{c.lineWidth=3;c.strokeStyle='rgba(4,14,24,.8)';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)};
const drawings=()=>{for(const d of pen?[...items,pen]:items){const A=G_(d.a,d),Z=d.b&&G_(d.b,d),a=P(A),b=Z&&P(Z),col=d===aim?'#f08a7c':'#dfeaf0',R=b?Math.hypot(b[0]-a[0],b[1]-a[1]):0;
  if(d.kind==='ruler'?Math.max(a[0],b[0])<-160||Math.min(a[0],b[0])>W+160||Math.max(a[1],b[1])<-20||Math.min(a[1],b[1])>H+20:a[0]+R<-60||a[0]-R>W+60||a[1]+R<-20||a[1]-R>H+30)continue;
  const at=grab&&grab.d===d;c.strokeStyle=col;c.lineWidth=1.5;c.beginPath();
  if(d.kind==='marker'){const x=a[0],y=a[1];if(held&&held.d===d){c.fillStyle='rgba(180,230,245,.28)';c.arc(x,y,11,0,7);c.fill();c.beginPath()}c.moveTo(x,y);c.bezierCurveTo(x-1,y-4,x-6,y-7,x-6,y-11.5);c.arc(x,y-11.5,6,Math.PI,0);c.bezierCurveTo(x+6,y-7,x+1,y-4,x,y);c.fillStyle='rgba(6,19,31,.75)';c.fill();if(at)c.strokeStyle=LOOKS.chosen;c.stroke();c.fillStyle=col;c.beginPath();c.arc(x,y-11.5,1.7,0,7);c.fill();label('M'+d.n,x+10,y-8,col);continue}
  if(d.kind==='circle'){c.arc(...a,R,0,7);c.moveTo(a[0]-3.5,a[1]);c.lineTo(a[0]+3.5,a[1]);c.moveTo(a[0],a[1]-3.5);c.lineTo(a[0],a[1]+3.5);c.stroke();c.textAlign='center';const top=a[1]-R-6;label('R '+G.inverse(A,Z).nm.toFixed(2)+' nmi',a[0],top>12?top:a[1]+R+14,col);c.textAlign='left';if(R>7){knob(a,d,'a');knob(b,d,'b')}continue}
  if(R<1)continue;const u=(b[0]-a[0])/R*5,v=(b[1]-a[1])/R*5;c.moveTo(...a);c.lineTo(...b);for(const p of[a,b]){c.moveTo(p[0]-v,p[1]+u);c.lineTo(p[0]+v,p[1]-u)}c.stroke();
  if(R>7){knob(a,d,'a');knob(b,d,'b')}const t=brgd(A,Z),w=c.measureText(t).width,x=b[0]+(u<0?-w-9:9);label(t,Math.max(4,Math.min(W-w-4,x)),b[1]+(d.b.unit?30:v<0?-6:14),col)}c.lineWidth=1}; // at a ship: below her name
Object.defineProperties(NAV,{marks:{get:()=>wps.length},chosen:{get:()=>sel>=0?sel:mine?-2:-1},list:{get:()=>MENU.isConnected}});
const seg=(a,b,col,dash)=>{c.strokeStyle=col;c.setLineDash(dash||[]);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([])};
NAV.load=(g,t)=>{NAV.grid=g;NAV.tid=t;build()};
// SMOOTH MOVEMENT. The scale glides to its goal, the chart follows the hand and rolls out after it, and a middle click brings it back in one soft move.
const glide=dt=>{const pull=down&&down.moved&&down.i<0&&!down.h;if(ppm!==goal){const a=!follow&&(pull?mouse:anchor),m=a&&unloc(...a),f=Math.log(goal/ppm);ppm=Math.abs(f)<4e-4?goal:ppm*Math.exp(f*(1-Math.exp(-dt*13)));if(m){pan.e=m.e-(a[0]-W/2)/ppm;pan.n=m.n+(a[1]-H/2)/ppm}}
 if(follow){const q=Math.hypot(gap.e,gap.n)*ppm<.04?0:Math.exp(-dt*9);gap.e*=q;gap.n*=q;pan.e=own.m.e+gap.e;pan.n=own.m.n+gap.n;return}
 if(pull){const e=down.at.e-(mouse[0]-W/2)/ppm,n=down.at.n+(mouse[1]-H/2)/ppm,q=1-Math.exp(-dt*28);if(dt>0){vel.e+=((e-pan.e)/dt-vel.e)*q;vel.n+=((n-pan.n)/dt-vel.n)*q}pan.e=e;pan.n=n;return}
 if(vel.e||vel.n){pan.e+=vel.e*dt;pan.n+=vel.n*dt;const q=Math.exp(-dt*5.5);vel.e*=q;vel.n*=q;if(Math.hypot(vel.e,vel.n)*ppm<3)vel.e=vel.n=0}};
// THE FIXED LINES (depth lines and coasts) are many thousands of strokes. They stand on a picture of their own, a quarter larger than the chart on each side,
// which is only moved. A new one is drawn beside it, a little in every picture, when the scale changes or its edge comes near; then the two change places.
let front=null,back=null,job=null;
const sheet=(e,n,scale)=>{const L=back||{o:document.createElement('canvas')};back=null;L.c=L.c||L.o.getContext('2d');const mx=Math.round(W*k*.25),my=Math.round(H*k*.25);L.w=cv.width+2*mx;L.h=cv.height+2*my;if(L.o.width!==L.w||L.o.height!==L.h){L.o.width=L.w;L.o.height=L.h}else L.c.clearRect(0,0,L.w,L.h);return Object.assign(L,{e,n,ppm:scale,k})};
function*engrave(L){const q=L.c,f=L.ppm*L.k,ox=L.w/2-L.e*f,oy=L.h/2+L.n*f,hw=L.w/2/f,hh=L.h/2/f,a=L.e-hw,b=L.n-hh,c_=L.e+hw,d=L.n+hh,off=p=>p.c<a||p.a>c_||p.d<b||p.b>d;let n=0;yield;
 q.lineWidth=L.k;q.lineJoin='round';q.strokeStyle='#7fb8c855';for(const l of lines){q.beginPath();for(const p of l.parts){if(off(p))continue;const xy=p.xy;for(let i=0;i<xy.length;i+=4){q.moveTo(ox+xy[i]*f,oy-xy[i+1]*f);q.lineTo(ox+xy[i+2]*f,oy-xy[i+3]*f)}if(++n%8===0){q.stroke();yield;q.beginPath()}}q.stroke()}
 // land, from the measured shorelines
 q.fillStyle='#68704a';q.strokeStyle='#e8d9a8';q.beginPath();for(const l of coast){if(off(l))continue;let X=0,Y=0;for(let i=0;i<l.p.length;i+=2){const x=ox+l.p[i]*f,y=oy-l.p[i+1]*f;if(!i)q.moveTo(X=x,Y=y);else if(Math.abs(x-X)+Math.abs(y-Y)>.4)q.lineTo(X=x,Y=y)}q.closePath()}yield;q.fill('evenodd');yield;q.stroke()}
const fixed=()=>{const f=!follow&&anchor&&ppm!==goal?anchor:[W/2,H/2],m=unloc(...f),e=m.e-(f[0]-W/2)/goal,n=m.n+(f[1]-H/2)/goal; // where the chart will stand when it has reached its scale
 if(front&&!job){const dx=(e-front.e)*goal,dy=(n-front.n)*goal,rest=!follow&&!down&&!vel.e&&!vel.n&&ppm===goal,part=v=>Math.abs(v*k-Math.round(v*k))>.02;
  if(Math.abs(goal/front.ppm-1)>1e-6||Math.abs(dx)>W*.17||Math.abs(dy)>H*.17||rest&&(part(dx)||part(dy))){const L=sheet(e,n,goal);job={L,run:engrave(L)}}}
 if(!front){job=null;const L=sheet(e,n,goal);for(const _ of engrave(L));front=L;NAV.sheets=(NAV.sheets||0)+1}
 else if(job){const t=performance.now();let r;do r=job.run.next();while(!r.done&&performance.now()-t<1);if(r.done){back=front;front=job.L;job=null;NAV.sheets++}}};
// called when the window or the place of the chart changes
NAV.fit=()=>{const w=el.clientWidth,h=el.clientHeight,d=devicePixelRatio||1;if(w===W&&h===H&&d===k)return;W=w;H=h;k=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px';front=back=job=null;was=''};
let was='',eta=[],told={},seen=-1,wrote=0,text='';
const soft=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)},t3=v=>String(Math.round(v)%360).padStart(3,'0')+'°T';
// what the camera sees, from above: its direction and the real width of its picture, wider when it looks down. The ship camera belongs to the ship: its cone
// starts at her centre. Only the free camera has a place of its own, marked with a dot
const sight=(v,o,aboard)=>{const p=aboard?o:loc(v.e,v.n),far=Math.hypot(p[0]-o[0],p[1]-o[1]),M=9;
 if(!aboard&&(p[0]<0||p[1]<0||p[0]>W||p[1]>H)){const a=Math.atan2(p[1]-H/2,p[0]-W/2),q=Math.min((W/2-M)/Math.abs(Math.cos(a)||1e-9),(H/2-M)/Math.abs(Math.sin(a)||1e-9)); // outside the chart: an arrow at its edge shows where
  c.save();c.translate(W/2+Math.cos(a)*q,H/2+Math.sin(a)*q);c.rotate(a);c.fillStyle=LOOKS.accent;c.beginPath();c.moveTo(6,0);c.lineTo(-3,-5);c.lineTo(-3,5);c.fill();c.restore();return}
 const half=Math.min(85*D,Math.atan(Math.tan(v.fov*D/2)*v.aspect/Math.max(.02,Math.cos(v.pitch)))),R=(NAV.open?170:78)*(.5+.5*Math.cos(v.pitch)),a=v.brg*D-Math.PI/2,g=c.createRadialGradient(...p,0,...p,R),e=c.createRadialGradient(...p,0,...p,R);
 g.addColorStop(0,'rgba(108,197,226,.42)');g.addColorStop(.55,'rgba(108,197,226,.17)');g.addColorStop(1,'rgba(108,197,226,0)');e.addColorStop(0,'rgba(180,230,245,.95)');e.addColorStop(1,'rgba(180,230,245,0)');
 c.fillStyle=g;c.beginPath();c.moveTo(...p);c.arc(...p,R,a-half,a+half);c.closePath();c.fill();c.strokeStyle=e;c.beginPath();for(const q of[a-half,a+half]){c.moveTo(...p);c.lineTo(p[0]+Math.cos(q)*R,p[1]+Math.sin(q)*R)}c.stroke();
 const seen=aboard?0:soft(12,22,far);if(seen){c.globalAlpha=seen;c.fillStyle='#071521';c.strokeStyle='#b4e6f5';c.lineWidth=1.4;c.beginPath();c.arc(...p,3.6,0,7);c.fill();c.stroke();c.lineWidth=1;c.globalAlpha=1}};
// own ship: the surface sign of the naval tactical display system, a circle, with a cross through it. Upright; the short line shows the heading
const symbol=(o,hdg)=>{if(held==='own'){c.fillStyle='rgba(180,230,245,.22)';c.beginPath();c.arc(...o,15,0,7);c.fill()}const r=NAV.open?8.5:7,a=hdg*D,q=r+4.5,l=5.5;c.strokeStyle=LOOKS.own;c.lineWidth=1.9;c.beginPath();c.arc(...o,r,0,7);c.moveTo(...o);c.lineTo(o[0]+Math.sin(a)*(r+8),o[1]-Math.cos(a)*(r+8));c.stroke();
 c.lineWidth=1.2;c.beginPath();c.moveTo(o[0]-r,o[1]);c.lineTo(o[0]+r,o[1]);c.moveTo(o[0],o[1]-r);c.lineTo(o[0],o[1]+r);c.stroke();
 if(lit>0){c.globalAlpha=lit;c.lineWidth=1.5;c.strokeStyle='#eef8fc';c.beginPath();for(const[x,y]of[[1,1],[-1,1],[-1,-1],[1,-1]]){c.moveTo(o[0]+x*q,o[1]+y*(q-l));c.lineTo(o[0]+x*q,o[1]+y*q);c.lineTo(o[0]+x*(q-l),o[1]+y*q)}c.stroke();c.globalAlpha=1}
 c.lineWidth=1;c.font=LOOKS.sign;c.fillStyle=LOOKS.own;c.fillText('PES (FFG)',o[0]+q+4,o[1]-2);c.font=LOOKS.small};
// depths stand at fixed places of the sea and move with it; closer in, more of them fade in between
const depths=o=>{const s=2**Math.ceil(Math.log2(130/ppm)),q=s*ppm,fine=soft(130,175,q),a=unloc(-20,H+10),b=unloc(W,-10);c.fillStyle='#a9c9d6';if(deep.size>6000)deep.clear();
 for(let i=Math.ceil(a.e/s);i*s<b.e;i++)for(let j=Math.ceil(a.n/s);j*s<b.n;j++){const key=s+':'+i+':'+j;let t=deep.get(key);if(t===undefined){const g=geo({e:i*s,n:j*s}),z=NAV.grid.elevation(g.lat,g.lon);deep.set(key,t=z!==null&&z<0?String(Math.round(-z)):'')}
  const v=i%2||j%2?fine:1;if(!t||v<.02)continue;const p=loc(i*s,j*s);if(Math.hypot(p[0]+9-o[0],p[1]-4-o[1])<30)continue;c.globalAlpha=v;c.fillText(t,...p)}c.globalAlpha=1};
const paint=s=>{c.setTransform(cv.width/W,0,0,cv.height/H,0,0);c.fillStyle='#06131f';c.fillRect(0,0,W,H);c.textRendering='geometricPrecision';c.font=LOOKS.small;c.lineWidth=1;
 if(shade){const[x,y]=loc(-shade.half,shade.half),w=2*shade.half*ppm;c.drawImage(shade.o,x,y,w,w)}
 {const q=ppm/front.ppm/front.k,p=loc(front.e,front.n);c.drawImage(front.o,p[0]-front.w*q/2,p[1]-front.h*q/2,front.w*q,front.h*q)}
 const o=loc(own.m.e,own.m.n);if(NAV.grid&&NAV.open)depths(o);
 c.font=LOOKS.names;for(const[n,la,lo]of[['San Andrés',12.55,-81.715],['Providencia',13.345,-81.375]]){const q=P({lat:la,lon:lo});c.fillStyle='#fff';c.fillText(n,q[0]+10,q[1])}c.font=LOOKS.small;
 // graticule
 const a=geo(unloc(0,H)),b=geo(unloc(W,0)),st=[1/60,5/60,10/60,.5,1].find(v=>v*60*NM*ppm>90)||1;
 for(let la=Math.ceil(a.lat/st)*st;la<b.lat;la+=st)seg(P({lat:la,lon:a.lon}),P({lat:la,lon:b.lon}),'#ffffff18');
 for(let lo=Math.ceil(a.lon/st)*st;lo<b.lon;lo+=st)seg(P({lat:a.lat,lon:lo}),P({lat:b.lat,lon:lo}),'#ffffff18');
 // operating area boundary
 const h=G.AREA.sizeNm*NM/2;c.strokeStyle=LOOKS.accent+'55';c.strokeRect(...loc(-h,h),2*h*ppm,2*h*ppm);
 if(s.cam)sight(s.cam,o,s.aboard);
 drawings();
 // the ordered course, when no route gives it
 const r=NAV.open?8.5:7,ray=(deg,len)=>[o[0]+Math.sin(deg*D)*len,o[1]-Math.cos(deg*D)*len];if(NAV.cmd!==null&&!go)seg(ray(NAV.cmd,r),ray(NAV.cmd,200),LOOKS.route,[7,5]);
 // the route; broken lines while the helmsman does not follow it. The lines end at the squares. A loop is drawn closed, and brighter from the ship to her next place
 if(wps.length){const q=5,n=wps.length,L=wps.map(P),step=(b,p,ship,col)=>{const dx=p[0]-b[0],dy=p[1]-b[1],t=q/(Math.max(Math.abs(dx),Math.abs(dy))||1),f=ship?r/(Math.hypot(dx,dy)||1):t;if(f+t<1)seg([b[0]+dx*f,b[1]+dy*f],[p[0]-dx*t,p[1]-dy*t],col,go?null:[6,5])},dim=LOOKS.route+(go&&!loop?'':'99');
  c.lineWidth=1.4;for(let i=1;i<n;i++)step(L[i-1],L[i],false,dim);if(loop&&n>2)step(L[n-1],L[0],false,dim);step(o,L[leg],true,LOOKS.route+(go?'':'99'));
  L.forEach((p,i)=>{const on=i===sel;c.strokeStyle=c.fillStyle=on?LOOKS.chosen:LOOKS.route;c.lineWidth=on?2:1.5;c.strokeRect(p[0]-q,p[1]-q,2*q,2*q);const w=p[0]+q+68>W;c.textAlign=w?'right':'left';const tx=p[0]+(w?-1:1)*(q+5);c.fillText('WP'+(i+1),tx,p[1]-1);c.fillStyle='#c3d2dc';c.fillText('ETA '+eta[i],tx,p[1]+12)});c.textAlign='left';c.lineWidth=1}
 symbol(o,s.hdg);
 // scale bar, in the bottom left corner
 const bar=[.1,.5,1,5,10,20,50].find(v=>v*NM*ppm>80)||50,by=foot-12;seg([12,by],[12+bar*NM*ppm,by],'#fff');c.fillStyle='#fff';c.fillText(bar+' nmi',12,by-6)};
// the read-outs of the large chart, ten times a second like those of the ship
const inform=s=>{const q=keel(NAV.grid,NAV.tid,own.g,root.VESSEL.navDraft),cur=mouse&&geo(unloc(...mouse)),n=['POS  '+G.format(own.g),'HDG  '+t3(s.hdg),'COG  '+t3(s.cog),'ORD  '+(NAV.cmd===null?'manual':t3(NAV.cmd)),'STW  '+s.kn.toFixed(1)+' kts','SOG  '+s.sog.toFixed(1)+' kts',
  'KEEL '+q.text+(q.warn?'  ⚠ SHOAL':''),q.note||'',sel>=0?'WP'+(sel+1)+'  '+brgd(own.g,wps[sel]):'',cur?'CUR  '+G.format(cur)+'\n     '+brgd(own.g,cur):''].filter(Boolean).join('\n');if(n!==text)$('mi').textContent=text=n};
// s: x, north (m from the start), hdg, cog, sog, kn, cam {x, north, brg, pitch, fov, aspect}. Called for every picture; draws only when something in it has moved
const CTL=document.getElementById('ctl');
NAV.draw=(s,dt,sdt)=>{NAV.heading=s.hdg;own={...s,g:G.toGeo(s.x,s.north)};own.m=G.toLocal(own.g.lat,own.g.lon);if(s.cam){s.cam.e=own.m.e+s.cam.x-s.x;s.cam.n=own.m.n+s.cam.north-s.north}
 if(NAV.shown!==NAV.open){el.classList.toggle('open',NAV.shown=NAV.open);el.querySelectorAll('.box').forEach(b=>b.hidden=!NAV.open);NAV.fit();if(!NAV.open)mouse=null;down=pen=aim=held=null;ink++;close();el.classList.remove('moving')} 
 // a waypoint under the hand
 if(down&&down.moved&&down.i>=0&&mouse){wps[down.i]=geo(unloc(...mouse));rev++;if(down.i===leg)fresh()}
 pace+=(s.sog-pace)*(pace?1-Math.exp(-dt/4):1);if(!NAV.open&&s.aboard)mine=true;steer(sdt);if(MENU.isConnected&&!wps.length)close();
 const now=performance.now();if(wps.length&&(rev!==seen||UI.zulu!==told.z||now-told.t>400)){seen=rev;told={t:now,z:UI.zulu};eta=arrivals()}
 press('lock',follow);if(NAV.hidden||!W||UI.hidden&&!NAV.open)return;glide(dt);over();lit=mine||held==='own'?Math.min(1,lit+dt*7):Math.max(0,lit-dt*7);fixed();
 // foot: lowest free line at the left, above the panel of the ship on the large chart
 if(!NAV.open||UI.hidden)foot=H;else if(foot===H||now-wrote>95)foot=CTL.offsetTop;
 if(NAV.open&&!UI.hidden&&now-wrote>95){wrote=now;inform(s)}
 // two hundredths of a screen point, a tenth of a degree: less than that nobody can see
 const x=v=>Math.round(v*ppm*50),v=s.cam||0,key=[x(pan.e),x(pan.n),ppm,x(own.m.e),x(own.m.n),s.hdg.toFixed(1),go?'':NAV.cmd,s.aboard||x(v.e)+' '+x(v.n),v&&v.brg.toFixed(1),v&&v.pitch.toFixed(2),v.fov,v.aspect,sel,rev,ink,go,lit,wps.length&&eta.join(),foot,NAV.sheets].join();
 if(key===was)return;was=key;NAV.count=(NAV.count||0)+1;paint(s)};
})(typeof window!=='undefined'?window:globalThis);
