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
el.innerHTML=`<canvas></canvas><div class="box" id="mi"></div><div class="box" id="mt">
<button data-m="pan">Pan</button><button data-m="wpt">Waypoint</button><button data-m="meas">Measure</button>
<button id="zi">+</button><button id="zo">−</button><button id="ctr">Own ship</button><br>
<button id="steer">Steer to WPT</button><button id="del">Delete WPT</button><br>
<label hidden>Ordered course <input id="crs" type="number" min="0" max="359" placeholder="manual"></label><br>
<label>Current set <input id="set" type="number" value="0">° drift <input id="dr" type="number" value="0" step="0.5"> kts</label><br>
<label hidden>GEBCO .asc <input id="fg" type="file" accept=".asc"></label><label hidden>TID .asc <input id="ft" type="file" accept=".asc"></label><div id="msg"></div></div>`;
document.head.insertAdjacentHTML('beforeend','<style>#map{position:fixed;inset:0;z-index:5;overflow:hidden;background:#06131f}#map canvas{touch-action:none}#mi{left:10px;top:10px;white-space:pre}#mt{right:10px;top:10px;max-width:310px}#mt input[type=number]{width:52px}#mt input[type=file]{width:190px}</style>');
document.body.appendChild(el);
const $=i=>document.getElementById(i),cv=el.querySelector('canvas'),c=cv.getContext('2d',{alpha:false});
// W, H: size on the page, k: points of the screen for one of them. ppm: scale now (page points for one metre), goal: the scale it glides to.
let mode='pan',W=0,H=0,k=1,ppm=.02,goal=.02,anchor=null,pan={e:0,n:0},gap={e:0,n:0},vel={e:0,n:0},follow=true,wps=[],sel=-1,mine=false,lit=0,meas=[],mouse=null,own=null,down=null,shade=null,lines=[],coast=[],deep=new Map();
const loc=(e,n)=>[W/2+(e-pan.e)*ppm,H/2-(n-pan.n)*ppm];
const unloc=(x,y)=>({e:pan.e+(x-W/2)/ppm,n:pan.n-(y-H/2)/ppm});
// sim metres (from start point) <-> map metres (from area centre), via latitude/longitude
const geo=p=>G.localToGeo(p.e,p.n),brgd=(a,b)=>{const r=G.inverse(a,b);return String(Math.round(r.brg)%360).padStart(3,'0')+'°T  '+r.nm.toFixed(2)+' nm'};
// at: the point that keeps its place while zooming; the ship, when the chart follows her
const zoom=(f,at)=>{goal=Math.max(.001,Math.min(1,goal*f));anchor=at||null};
const free=()=>{if(follow){follow=false;gap.e=gap.n=0}},home=()=>{if(!follow&&own){follow=true;gap={e:pan.e-own.m.e,n:pan.n-own.m.n};vel.e=vel.n=0}};
el.dataset.tool=mode;el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{el.dataset.tool=mode=b.dataset.m;meas=[];el.querySelectorAll('[data-m]').forEach(q=>q.classList.toggle('on',q==b))});
$('zi').onclick=()=>zoom(1.5);$('zo').onclick=()=>zoom(1/1.5);$('ctr').onclick=home;
$('del').onclick=()=>{if(sel>=0){wps.splice(sel,1);sel=-1}};
$('steer').onclick=()=>{if(sel>=0&&own){NAV.cmd=G.inverse(own.g,wps[sel]).brg;$('crs').value=Math.round(NAV.cmd)}};
$('crs').onchange=e=>NAV.cmd=e.target.value===''?null:wrap(+e.target.value);
$('set').onchange=e=>NAV.set=wrap(+e.target.value||0);$('dr').onchange=e=>NAV.drift=Math.max(0,+e.target.value||0);
NAV.manual=()=>{NAV.cmd=null;$('crs').value=''};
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
const load=(id,key)=>$(id).onchange=async e=>{try{$('msg').textContent='Reading…';NAV[key]=G.loadAsc(await e.target.files[0].text());if(key=='grid')build();$('msg').textContent='Loaded.'}catch(x){$('msg').textContent='Could not read file: '+x.message}};
load('fg','grid');load('ft','tid');
cv.onwheel=e=>{e.preventDefault();const y=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);zoom(Math.exp(-Math.max(-.5,Math.min(.5,y*.0018))),[e.offsetX,e.offsetY])};
cv.onpointerdown=e=>{if(!NAV.open)return;down={x:e.clientX,y:e.clientY,at:unloc(e.offsetX,e.offsetY),moved:false};vel.e=vel.n=0;cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{mouse=[e.offsetX,e.offsetY];if(!down)return;
 if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down.moved=true;down.at=unloc(...mouse);free();el.classList.add('moving')}};
cv.onpointercancel=()=>{down=null;el.classList.remove('moving')};
// the ship or a waypoint under the mouse: the cursor shows that it can be chosen
const over=()=>{const v=!down&&mouse&&own&&mode!=='meas'&&(onShip(...mouse)||wps.some(w=>{const q=P(w);return Math.hypot(q[0]-mouse[0],q[1]-mouse[1])<12}))?'wpt':'';if(v!==over.was)el.dataset.over=over.was=v};
const onShip=(x,y)=>{const q=loc(own.m.e,own.m.n);return Math.hypot(q[0]-x,q[1]-y)<15};
cv.onpointerup=e=>{const d=down;down=null;el.classList.remove('moving');if(!d||d.moved)return;const x=e.offsetX,y=e.offsetY,g=geo(unloc(x,y));
 if(mode=='meas'){meas=meas.length>1?[g]:[...meas,g];return}const hit=wps.findIndex(w=>{const q=P(w);return Math.hypot(q[0]-x,q[1]-y)<12});
 if(hit>=0){sel=hit;mine=false}else if(own&&onShip(x,y)){mine=!mine;if(mine)sel=-1}else{mine=false;if(mode=='wpt'){wps.push(g);sel=wps.length-1}}};
const P=g=>{const p=G.toLocal(g.lat,g.lon);return loc(p.e,p.n)};
// what lies under a point of the picture, for the cursor and the hover boxes; reads only
NAV.at=(x,y)=>{if(!own)return null;const near=(p,r)=>Math.hypot(p[0]-x,p[1]-y)<r,i=wps.findIndex(w=>near(P(w),12)),m=unloc(x,y),g=geo(m),from=G.inverse(own.g,g);
 if(i>=0)return{kind:'wpt',i,chosen:i===sel,...G.inverse(own.g,wps[i])};if(onShip(x,y))return{kind:'ship',chosen:mine};
 const land=coast.find(l=>{if(m.e<l.a||m.e>l.c||m.n<l.b||m.n>l.d)return false;let q=false;for(let i=0,j=l.p.length-2;i<l.p.length;j=i,i+=2)if((l.p[i+1]>m.n)!==(l.p[j+1]>m.n)&&m.e<(l.p[j]-l.p[i])*(m.n-l.p[i+1])/(l.p[j+1]-l.p[i+1])+l.p[i])q=!q;return q});
 if(land)return{kind:'land',key:land.key,...from};const z=NAV.grid?NAV.grid.elevation(g.lat,g.lon):null;return{kind:'water',depth:z===null||z>=0?null:-z,...from}};
Object.defineProperties(NAV,{marks:{get:()=>wps.length},chosen:{get:()=>mine?-2:sel}});
const seg=(a,b,col,dash)=>{c.strokeStyle=col;c.setLineDash(dash||[]);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([])};
NAV.load=(g,t)=>{NAV.grid=g;NAV.tid=t;build()};
// SMOOTH MOVEMENT. The scale glides to its goal, the chart follows the hand and rolls out after it, and "Own ship" brings it back in one soft move.
const glide=dt=>{if(ppm!==goal){const a=!follow&&(down&&down.moved?mouse:anchor),m=a&&unloc(...a),f=Math.log(goal/ppm);ppm=Math.abs(f)<4e-4?goal:ppm*Math.exp(f*(1-Math.exp(-dt*13)));if(m){pan.e=m.e-(a[0]-W/2)/ppm;pan.n=m.n+(a[1]-H/2)/ppm}}
 if(follow){const q=Math.hypot(gap.e,gap.n)*ppm<.04?0:Math.exp(-dt*9);gap.e*=q;gap.n*=q;pan.e=own.m.e+gap.e;pan.n=own.m.n+gap.n;return}
 if(down&&down.moved){const e=down.at.e-(mouse[0]-W/2)/ppm,n=down.at.n+(mouse[1]-H/2)/ppm,q=1-Math.exp(-dt*28);if(dt>0){vel.e+=((e-pan.e)/dt-vel.e)*q;vel.n+=((n-pan.n)/dt-vel.n)*q}pan.e=e;pan.n=n;return}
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
let was='',wrote=0,text='';
const soft=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)},t3=v=>String(Math.round(v)%360).padStart(3,'0')+'°T';
const label=(s,x,y,col)=>{c.lineWidth=3;c.lineJoin='round';c.strokeStyle='rgba(5,14,23,.75)';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);c.lineWidth=1};
// what the camera sees, from above: its place, its direction and the real width of its picture, wider when it looks down
const sight=(v,o)=>{const p=loc(v.e,v.n),far=Math.hypot(p[0]-o[0],p[1]-o[1]),M=9;
 if(p[0]<0||p[1]<0||p[0]>W||p[1]>H){const a=Math.atan2(p[1]-H/2,p[0]-W/2),q=Math.min((W/2-M)/Math.abs(Math.cos(a)||1e-9),(H/2-M)/Math.abs(Math.sin(a)||1e-9)); // outside the chart: an arrow at its edge shows where
  c.save();c.translate(W/2+Math.cos(a)*q,H/2+Math.sin(a)*q);c.rotate(a);c.fillStyle=LOOKS.accent;c.beginPath();c.moveTo(6,0);c.lineTo(-3,-5);c.lineTo(-3,5);c.fill();c.restore();return}
 const half=Math.min(85*D,Math.atan(Math.tan(v.fov*D/2)*v.aspect/Math.max(.02,Math.cos(v.pitch)))),R=(NAV.open?170:78)*(.5+.5*Math.cos(v.pitch)),a=v.brg*D-Math.PI/2,g=c.createRadialGradient(...p,0,...p,R),e=c.createRadialGradient(...p,0,...p,R);
 g.addColorStop(0,'rgba(108,197,226,.42)');g.addColorStop(.55,'rgba(108,197,226,.17)');g.addColorStop(1,'rgba(108,197,226,0)');e.addColorStop(0,'rgba(180,230,245,.95)');e.addColorStop(1,'rgba(180,230,245,0)');
 c.fillStyle=g;c.beginPath();c.moveTo(...p);c.arc(...p,R,a-half,a+half);c.closePath();c.fill();c.strokeStyle=e;c.beginPath();for(const q of[a-half,a+half]){c.moveTo(...p);c.lineTo(p[0]+Math.cos(q)*R,p[1]+Math.sin(q)*R)}c.stroke();
 const seen=soft(12,22,far);if(seen){c.globalAlpha=seen;c.fillStyle='#071521';c.strokeStyle='#b4e6f5';c.lineWidth=1.4;c.beginPath();c.arc(...p,3.6,0,7);c.fill();c.stroke();c.lineWidth=1;c.globalAlpha=1}};
// own ship: the surface sign of the naval tactical display system, a blue circle, with a cross in it. Upright; the line shows the heading
const symbol=o=>{const r=NAV.open?11:8.5,a=r*.58;c.fillStyle='rgba(5,20,34,.62)';c.beginPath();c.arc(...o,r,0,7);c.fill();
 for(const[w,col]of[[4,'rgba(4,12,20,.75)'],[1.9,LOOKS.own]]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(...o,r,0,7);c.moveTo(o[0]-a,o[1]);c.lineTo(o[0]+a,o[1]);c.moveTo(o[0],o[1]-a);c.lineTo(o[0],o[1]+a);c.stroke()}
 if(lit>0){const q=r+5+(1-lit)*6,l=5;c.globalAlpha=lit;c.lineWidth=1.4;c.strokeStyle='#b4e6f5';c.beginPath();for(const[x,y]of[[1,1],[-1,1],[-1,-1],[1,-1]]){c.moveTo(o[0]+x*q,o[1]+y*(q-l));c.lineTo(o[0]+x*q,o[1]+y*q);c.lineTo(o[0]+x*(q-l),o[1]+y*q)}c.stroke();if(NAV.open){label('PES',o[0]+q+7,o[1]-3,'#f1f8fb');label(t3(own.hdg)+'  '+own.kn.toFixed(1)+' kts',o[0]+q+7,o[1]+11,'#c3d2dc')}c.globalAlpha=1}c.lineWidth=1};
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
 if(s.cam)sight(s.cam,o);
 // vectors from the edge of the sign (length = 6 minutes of travel)
 const r=NAV.open?11:8.5,ray=(deg,len)=>[o[0]+Math.sin(deg*D)*len,o[1]-Math.cos(deg*D)*len],vec=kn=>Math.max(30,Math.abs(kn)*.1*NM*ppm);
 seg(ray(s.hdg,r),ray(s.hdg,vec(s.kn)+20),'#fff');seg(ray(s.cog,r),ray(s.cog,vec(s.sog)),'#7dff8a');if(NAV.cmd!==null)seg(ray(NAV.cmd,r),ray(NAV.cmd,200),'#ffb347',[7,5]);
 wps.forEach((w,i)=>{const p=P(w);if(i)seg(P(wps[i-1]),p,'#c9a0ff88');c.strokeStyle=i==sel?'#ffb347':'#c9a0ff';c.strokeRect(p[0]-5,p[1]-5,10,10);c.fillStyle=c.strokeStyle;c.fillText('WP'+(i+1),p[0]+8,p[1])});
 symbol(o);
 if(meas.length){const e=meas[1]||(mouse&&geo(unloc(...mouse)));if(e){seg(P(meas[0]),P(e),'#ff6b6b');const q=P(e);c.fillStyle='#ff9b9b';c.fillText(brgd(meas[0],e),q[0]+8,q[1]-8)}}
 // north arrow (true north at map centre) and scale bar
 const mid=geo(pan),up=P({lat:mid.lat+.05,lon:mid.lon}),ang=Math.atan2(up[0]-W/2,H/2-up[1]);
 c.save();c.translate(W/2,32);c.rotate(ang);c.fillStyle='#fff';c.fillText('N',-3,-10);c.beginPath();c.moveTo(0,-8);c.lineTo(5,10);c.lineTo(-5,10);c.fill();c.restore();
 const bar=[.1,.5,1,5,10,20,50].find(v=>v*NM*ppm>80)||50,by=H*.68;seg([14,by],[14+bar*NM*ppm,by],'#fff');c.fillStyle='#fff';c.fillText(bar+' nm',14,by-6)};
// the read-outs of the large chart, ten times a second like those of the ship
const inform=s=>{const q=keel(NAV.grid,NAV.tid,own.g,root.VESSEL.navDraft),cur=mouse&&geo(unloc(...mouse)),n=['POS  '+G.format(own.g),'HDG  '+t3(s.hdg),'COG  '+t3(s.cog),'ORD  '+(NAV.cmd===null?'manual':t3(NAV.cmd)),'STW  '+s.kn.toFixed(1)+' kts','SOG  '+s.sog.toFixed(1)+' kts',
  'KEEL '+q.text+(q.warn?'  ⚠ SHOAL':''),q.note||'',sel>=0?'WP'+(sel+1)+'  '+brgd(own.g,wps[sel]):'',cur?'CUR  '+G.format(cur)+'\n     '+brgd(own.g,cur):''].filter(Boolean).join('\n');if(n!==text)$('mi').textContent=text=n};
// s: x, north (m from the start), hdg, cog, sog, kn, cam {x, north, brg, pitch, fov, aspect}. Called for every picture; draws only when something in it has moved
NAV.draw=(s,dt)=>{NAV.heading=s.hdg;own={...s,g:G.toGeo(s.x,s.north)};own.m=G.toLocal(own.g.lat,own.g.lon);if(s.cam){s.cam.e=own.m.e+s.cam.x-s.x;s.cam.n=own.m.n+s.cam.north-s.north}
 if(NAV.shown!==NAV.open){el.classList.toggle('open',NAV.shown=NAV.open);el.querySelectorAll('.box').forEach(b=>b.hidden=!NAV.open);NAV.fit();if(!NAV.open){follow=true;gap.e=gap.n=vel.e=vel.n=0;down=mouse=null;el.classList.remove('moving')}}
 if(NAV.pick!==sel){NAV.pick=sel;for(const i of['steer','del'])$(i).setAttribute('aria-disabled',sel<0)}
 if(NAV.hidden||!W||UI.hidden&&!NAV.open)return;glide(dt);if(NAV.open)over();lit=mine?Math.min(1,lit+dt*7):Math.max(0,lit-dt*7);fixed();
 const now=performance.now();if(NAV.open&&!UI.hidden&&now-wrote>95){wrote=now;inform(s)}
 // two hundredths of a screen point, a tenth of a degree: less than that nobody can see
 const x=v=>Math.round(v*ppm*50),v=s.cam||0,key=[x(pan.e),x(pan.n),ppm,x(own.m.e),x(own.m.n),s.hdg.toFixed(1),s.cog.toFixed(1),s.kn.toFixed(1),s.sog.toFixed(1),NAV.cmd,x(v.e),x(v.n),v&&v.brg.toFixed(1),v&&v.pitch.toFixed(2),v.fov,v.aspect,sel,wps.length,lit,meas.length,meas.length===1&&mouse,NAV.sheets].join();
 if(key===was)return;was=key;NAV.count=(NAV.count||0)+1;paint(s)};
})(typeof window!=='undefined'?window:globalThis);
