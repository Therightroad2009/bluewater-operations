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
const $=i=>document.getElementById(i),cv=el.querySelector('canvas'),c=cv.getContext('2d');
let mode='pan',ppm=.02,pan={e:0,n:0},follow=true,wps=[],sel=-1,meas=[],cur=null,own=null,down=null,shade=null,lines=[],coast=[];
const loc=(e,n)=>[cv.width/2+(e-pan.e)*ppm,cv.height/2-(n-pan.n)*ppm];
const unloc=(x,y)=>({e:pan.e+(x-cv.width/2)/ppm,n:pan.n-(y-cv.height/2)/ppm});
// sim metres (from start point) <-> map metres (from area centre), via latitude/longitude
const geo=p=>G.localToGeo(p.e,p.n),brgd=(a,b)=>{const r=G.inverse(a,b);return String(Math.round(r.brg)%360).padStart(3,'0')+'°T  '+r.nm.toFixed(2)+' nm'};
const zoom=k=>ppm=Math.max(.001,Math.min(1,ppm*k));
el.dataset.tool=mode;el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{el.dataset.tool=mode=b.dataset.m;meas=[];el.querySelectorAll('[data-m]').forEach(q=>q.classList.toggle('on',q==b))});
$('zi').onclick=()=>zoom(1.5);$('zo').onclick=()=>zoom(1/1.5);$('ctr').onclick=()=>follow=true;
$('del').onclick=()=>{if(sel>=0){wps.splice(sel,1);sel=-1}};
$('steer').onclick=()=>{if(sel>=0&&own){NAV.cmd=G.inverse(own.g,wps[sel]).brg;$('crs').value=Math.round(NAV.cmd)}};
$('crs').onchange=e=>NAV.cmd=e.target.value===''?null:wrap(+e.target.value);
$('set').onchange=e=>NAV.set=wrap(+e.target.value||0);$('dr').onchange=e=>NAV.drift=Math.max(0,+e.target.value||0);
NAV.manual=()=>{NAV.cmd=null;$('crs').value=''};
function build(){const g=NAV.grid,h=g.header,W=h.ncols,H=h.nrows,d=h.cellsize;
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
cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1/1.2:1.2)};
cv.onpointerdown=e=>{if(!NAV.open)return;down={x:e.clientX,y:e.clientY,p:{...pan},moved:false};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{cur=unloc(e.offsetX,e.offsetY);if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;
 if(Math.hypot(dx,dy)>5&&!down.moved){down.moved=true;el.classList.add('moving')}if(down.moved){follow=false;pan={e:down.p.e-dx/ppm,n:down.p.n+dy/ppm}}};
cv.onpointerup=e=>{const d=down;down=null;el.classList.remove('moving');if(!d||d.moved)return;const m=unloc(e.offsetX,e.offsetY),g=geo(m);
 if(mode=='meas'){meas=meas.length>1?[g]:[...meas,g]}else{const hit=wps.findIndex(w=>{const p=G.toLocal(w.lat,w.lon),q=loc(p.e,p.n);return Math.hypot(q[0]-e.offsetX,q[1]-e.offsetY)<12});
  if(hit>=0)sel=hit;else if(mode=='wpt'){wps.push(g);sel=wps.length-1}}};
const P=g=>{const p=G.toLocal(g.lat,g.lon);return loc(p.e,p.n)};
// what lies under a point of the picture, for the cursor and the hover boxes; reads only
NAV.at=(x,y)=>{if(!own)return null;const near=(p,r)=>Math.hypot(p[0]-x,p[1]-y)<r,i=wps.findIndex(w=>near(P(w),12)),m=unloc(x,y),g=geo(m),from=G.inverse(own.g,g);
 if(i>=0)return{kind:'wpt',i,chosen:i===sel,...G.inverse(own.g,wps[i])};if(near(loc(own.m.e,own.m.n),13))return{kind:'ship'};
 const land=coast.find(l=>{if(m.e<l.a||m.e>l.c||m.n<l.b||m.n>l.d)return false;let q=false;for(let i=0,j=l.p.length-2;i<l.p.length;j=i,i+=2)if((l.p[i+1]>m.n)!==(l.p[j+1]>m.n)&&m.e<(l.p[j]-l.p[i])*(m.n-l.p[i+1])/(l.p[j+1]-l.p[i+1])+l.p[i])q=!q;return q});
 if(land)return{kind:'land',key:land.key,...from};const z=NAV.grid?NAV.grid.elevation(g.lat,g.lon):null;return{kind:'water',depth:z===null||z>=0?null:-z,...from}};
Object.defineProperties(NAV,{marks:{get:()=>wps.length},chosen:{get:()=>sel}});
const seg=(a,b,col,dash)=>{c.strokeStyle=col;c.setLineDash(dash||[]);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([])};
NAV.load=(g,t)=>{NAV.grid=g;NAV.tid=t;build()};
NAV.draw=s=>{NAV.heading=s.hdg;own={...s,g:G.toGeo(s.x,s.north)};own.m=G.toLocal(own.g.lat,own.g.lon);
 const W_=el.clientWidth,H_=el.clientHeight;if(cv.width!=W_||cv.height!=H_){cv.width=W_;cv.height=H_}
 if(!NAV.open)follow=true;el.querySelectorAll('.box').forEach(b=>b.hidden=!NAV.open);
 if(NAV.shown!==NAV.open)el.classList.toggle('open',NAV.shown=NAV.open);if(NAV.pick!==sel){NAV.pick=sel;for(const i of['steer','del'])$(i).setAttribute('aria-disabled',sel<0)}
 if(NAV.hidden)return;const tm=performance.now();if(tm-(NAV.last||0)<(NAV.open?40:450)&&NAV.was===NAV.open)return;NAV.last=tm;NAV.was=NAV.open;
 if(follow)pan={...own.m};c.clearRect(0,0,cv.width,cv.height);c.font=LOOKS.small;c.lineWidth=1;
 if(shade){const[x,y]=loc(-shade.half,shade.half),w=2*shade.half*ppm;c.drawImage(shade.o,x,y,w,w)}
 const lo=unloc(0,cv.height),hi=unloc(cv.width,0),ox=cv.width/2-pan.e*ppm,oy=cv.height/2+pan.n*ppm;
 c.strokeStyle='#7fb8c855';for(const l of lines){c.beginPath();for(const{xy,a,b,c:c_,d}of l.parts){if(c_<lo.e||a>hi.e||d<lo.n||b>hi.n)continue;for(let i=0;i<xy.length;i+=4){c.moveTo(ox+xy[i]*ppm,oy-xy[i+1]*ppm);c.lineTo(ox+xy[i+2]*ppm,oy-xy[i+3]*ppm)}}c.stroke()}
 // land, from the measured shorelines
 {c.fillStyle='#68704a';c.strokeStyle='#e8d9a8';c.beginPath();for(const l of coast){if(l.c<lo.e||l.a>hi.e||l.d<lo.n||l.b>hi.n)continue;for(let i=0;i<l.p.length;i+=2){const x=ox+l.p[i]*ppm,y=oy-l.p[i+1]*ppm;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath()}c.fill('evenodd');c.stroke()}
 if(NAV.grid&&NAV.open){c.fillStyle='#a9c9d6';for(let x=90;x<cv.width;x+=180)for(let y=90;y<cv.height;y+=140){const g=geo(unloc(x,y)),z=NAV.grid.elevation(g.lat,g.lon);if(z!==null&&z<0)c.fillText(Math.round(-z),x,y)}}
 c.fillStyle='#fff';c.font=LOOKS.names;for(const[n,la,lo]of[['San Andrés',12.55,-81.715],['Providencia',13.345,-81.375]]){const q=P({lat:la,lon:lo});c.fillText(n,q[0]+10,q[1])}c.font=LOOKS.small;
 // graticule
 const a=geo(unloc(0,cv.height)),b=geo(unloc(cv.width,0)),st=[1/60,5/60,10/60,.5,1].find(v=>v*60*NM*ppm>90)||1;c.fillStyle='#6b8a99';
 for(let la=Math.ceil(a.lat/st)*st;la<b.lat;la+=st){const p=P({lat:la,lon:a.lon}),q=P({lat:la,lon:b.lon});seg(p,q,'#ffffff18');c.fillText(G.format({lat:la,lon:a.lon}).split(' ')[0],4,p[1]-3)}
 for(let lo=Math.ceil(a.lon/st)*st;lo<b.lon;lo+=st){const p=P({lat:a.lat,lon:lo}),q=P({lat:b.lat,lon:lo});seg(p,q,'#ffffff18');c.fillText(G.format({lat:0,lon:lo}).split(' ')[1],q[0]+3,cv.height-4)}
 // operating area boundary
 const h=G.AREA.sizeNm*NM/2,tl=loc(-h,h);c.strokeStyle=LOOKS.accent+'55';c.strokeRect(...tl,2*h*ppm,2*h*ppm);
 // range rings, own ship, vectors (length = 6 minutes of travel)
 const o=loc(own.m.e,own.m.n),ring=[.25,.5,1,2,5,10,20,50].find(v=>v*NM*ppm>70)||50;
 for(let i=1;i<=4;i++){c.strokeStyle=LOOKS.accent+'44';c.beginPath();c.arc(...o,i*ring*NM*ppm,0,7);c.stroke();c.fillStyle=LOOKS.accent;c.fillText(+(i*ring).toFixed(2)+' nm',o[0]+3,o[1]-i*ring*NM*ppm-3)}
 const ray=(deg,len)=>[o[0]+Math.sin(deg*D)*len,o[1]-Math.cos(deg*D)*len],vec=kn=>Math.max(30,Math.abs(kn)*.1*NM*ppm);
 seg(o,ray(s.hdg,vec(s.kn)+20),'#fff');seg(o,ray(s.cog,vec(s.sog)),'#7dff8a');if(NAV.cmd!==null)seg(o,ray(NAV.cmd,200),'#ffb347',[7,5]);
 c.save();c.translate(...o);c.rotate(s.hdg*D);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-11);c.lineTo(6,8);c.lineTo(-6,8);c.fill();c.restore();
 wps.forEach((w,i)=>{const p=P(w);if(i)seg(P(wps[i-1]),p,'#c9a0ff88');c.strokeStyle=i==sel?'#ffb347':'#c9a0ff';c.strokeRect(p[0]-5,p[1]-5,10,10);c.fillStyle=c.strokeStyle;c.fillText('WP'+(i+1),p[0]+8,p[1])});
 if(meas.length){const e=meas[1]||(cur&&geo(cur));if(e){seg(P(meas[0]),P(e),'#ff6b6b');const q=P(e);c.fillStyle='#ff9b9b';c.fillText(brgd(meas[0],e),q[0]+8,q[1]-8)}}
 // north arrow (true north at map centre) and scale bar
 const mid=geo(pan),up=P({lat:mid.lat+.05,lon:mid.lon}),ang=Math.atan2(up[0]-cv.width/2,cv.height/2-up[1]);
 c.save();c.translate(cv.width/2,32);c.rotate(ang);c.fillStyle='#fff';c.fillText('N',-3,-10);c.beginPath();c.moveTo(0,-8);c.lineTo(5,10);c.lineTo(-5,10);c.fill();c.restore();
 const bar=[.1,.5,1,5,10,20,50].find(v=>v*NM*ppm>80)||50,by=cv.height*.68;seg([14,by],[14+bar*NM*ppm,by],'#fff');c.fillStyle='#fff';c.fillText(bar+' nm',14,by-6);
 const k=keel(NAV.grid,NAV.tid,own.g,root.VESSEL.navDraft),t=v=>String(Math.round(v)%360).padStart(3,'0')+'°T';
 $('mi').textContent=['POS  '+G.format(own.g),'HDG  '+t(s.hdg),'COG  '+t(s.cog),'ORD  '+(NAV.cmd===null?'manual':t(NAV.cmd)),'STW  '+s.kn.toFixed(1)+' kts','SOG  '+s.sog.toFixed(1)+' kts',
  'KEEL '+k.text+(k.warn?'  ⚠ SHOAL':''),k.note||'',sel>=0?'WP'+(sel+1)+'  '+brgd(own.g,wps[sel]):'',cur?'CUR  '+G.format(geo(cur))+'\n     '+brgd(own.g,geo(cur)):''].filter(Boolean).join('\n')};
})(typeof window!=='undefined'?window:globalThis);
