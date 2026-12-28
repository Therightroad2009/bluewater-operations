// WGS84 geodesy. Local frame: transverse Mercator (Kruger series, k0=1) centred on the operating area.
(function(root){
const AREA={id:'san-andres-providencia',lat0:12.95,lon0:-81.54,sizeNm:200,timeZone:'America/Bogota',start:{lat:12.55,lon:-81.655}};
const NM=1852,a=6378137,f=1/298.257223563,b=a*(1-f),D=Math.PI/180,n=f/(2-f),e=Math.sqrt(f*(2-f));
const A=a/(1+n)*(1+n*n/4+n**4/64);
const al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240],be=[n/2-2*n*n/3+37*n**3/96,n*n/48+n**3/15,17*n**3/480];
function fwd(lat,lon){const s=Math.sin(lat*D),t=Math.sinh(Math.atanh(s)-e*Math.atanh(e*s)),dl=(lon-AREA.lon0)*D;
 const xi=Math.atan2(t,Math.cos(dl)),et=Math.atanh(Math.sin(dl)/Math.hypot(1,t));let E=et,N=xi;
 al.forEach((c,i)=>{const k=2*(i+1);E+=c*Math.cos(k*xi)*Math.sinh(k*et);N+=c*Math.sin(k*xi)*Math.cosh(k*et)});return{e:A*E,n:A*N}}
const O=fwd(AREA.lat0,AREA.lon0),S=fwd(AREA.start.lat,AREA.start.lon);
function inv(E,N){const xi=(N+O.n)/A,et=E/A;let x=xi,y=et;
 be.forEach((c,i)=>{const k=2*(i+1);x-=c*Math.sin(k*xi)*Math.cosh(k*et);y-=c*Math.cos(k*xi)*Math.sinh(k*et)});
 const chi=Math.asin(Math.sin(x)/Math.cosh(y));let phi=chi;
 for(let i=0;i<6;i++)phi=Math.asin(Math.tanh(Math.atanh(Math.sin(chi))+e*Math.atanh(e*Math.sin(phi))));
 return{lat:phi/D,lon:AREA.lon0+Math.atan2(Math.sinh(y),Math.cos(x))/D}}
const toLocal=(lat,lon)=>{const p=fwd(lat,lon);return{e:p.e,n:p.n-O.n}};
// Vincenty inverse: distance in metres and initial true bearing
function inverse(p,q){const L=(q.lon-p.lon)*D,U1=Math.atan((1-f)*Math.tan(p.lat*D)),U2=Math.atan((1-f)*Math.tan(q.lat*D));
 const s1=Math.sin(U1),c1=Math.cos(U1),s2=Math.sin(U2),c2=Math.cos(U2);let l=L,prev,ss,cs,sg,c2a,cm,i=0;
 do{ss=Math.hypot(c2*Math.sin(l),c1*s2-s1*c2*Math.cos(l));if(!ss)return{m:0,nm:0,brg:0};
  cs=s1*s2+c1*c2*Math.cos(l);sg=Math.atan2(ss,cs);const sa=c1*c2*Math.sin(l)/ss;c2a=1-sa*sa;cm=c2a?cs-2*s1*s2/c2a:0;
  const C=f/16*c2a*(4+f*(4-3*c2a));prev=l;l=L+(1-C)*f*sa*(sg+C*ss*(cm+C*cs*(-1+2*cm*cm)))}while(Math.abs(l-prev)>1e-12&&++i<100);
 const u=c2a*(a*a-b*b)/(b*b),K=1+u/16384*(4096+u*(-768+u*(320-175*u))),B=u/1024*(256+u*(-128+u*(74-47*u)));
 const ds=B*ss*(cm+B/4*(cs*(-1+2*cm*cm)-B/6*cm*(-3+4*ss*ss)*(-3+4*cm*cm))),m=b*K*(sg-ds);
 return{m,nm:m/NM,brg:(Math.atan2(c2*Math.sin(l),c1*s2-s1*c2*Math.cos(l))/D+360)%360}}
// Esri ASCII grid (elevation in metres, negative below sea level). Returns null where there is no data.
function loadAsc(text){const tok=text.trim().split(/\s+/),h={};let i=0;
 while(isNaN(+tok[i])){h[tok[i].toLowerCase()]=+tok[i+1];i+=2}
 const{ncols:W,nrows:H,cellsize:c}=h,x0=h.xllcorner!==undefined?h.xllcorner+c/2:h.xllcenter,y0=h.yllcorner!==undefined?h.yllcorner+c/2:h.yllcenter;
 const z=Float32Array.from(tok.slice(i),Number);if(z.length!==W*H)throw Error('Grid size mismatch');
 return makeGrid(h,z)}
function makeGrid(h,z){const{ncols:W,nrows:H,cellsize:c}=h,x0=h.xllcorner!==undefined?h.xllcorner+c/2:h.xllcenter,y0=h.yllcorner!==undefined?h.yllcorner+c/2:h.yllcenter;
 const at=(col,row)=>{const v=z[(H-1-row)*W+col];return v===h.nodata_value?null:v};
 return{header:h,data:z,nearest:(lat,lon)=>{const i=Math.round((lon-x0)/c),j=Math.round((lat-y0)/c);return i<0||j<0||i>=W||j>=H?null:at(i,j)},elevation(lat,lon){const x=(lon-x0)/c,y=(lat-y0)/c;if(x<0||y<0||x>W-1||y>H-1)return null;
  const i=Math.min(W-2,Math.floor(x)),j=Math.min(H-2,Math.floor(y)),u=x-i,v=y-j,p=[at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1)];
  return p.includes(null)?null:(p[0]*(1-u)+p[1]*u)*(1-v)+(p[2]*(1-u)+p[3]*u)*v}}}
async function unpack(B){const raw=async s=>new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return{grid:makeGrid(B.header,new Int16Array(await raw(B.z))),tid:makeGrid(B.header,new Uint8Array(await raw(B.tid)))}}
const underKeel=(grid,lat,lon,draught)=>{const z=grid.elevation(lat,lon);return z===null?null:-z-draught};
const dm=(v,w,p,m)=>{const t=Math.round(Math.abs(v)*6000);return String(Math.floor(t/6000)).padStart(w,'0')+'°'+(t%6000/100).toFixed(2).padStart(5,'0')+'′'+(v<0?m:p)};
const G={AREA,NM,toLocal,inverse,loadAsc,makeGrid,unpack,underKeel,toGeo:(x,north)=>{const s=toLocal(AREA.start.lat,AREA.start.lon);return inv(x+s.e,north+s.n)},
 localToGeo:inv,format:g=>dm(g.lat,2,'N','S')+' '+dm(g.lon,3,'E','W')};
root.Geo=G;if(typeof module!=='undefined')module.exports=G;
})(typeof window!=='undefined'?window:globalThis);
