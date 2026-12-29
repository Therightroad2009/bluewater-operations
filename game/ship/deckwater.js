// WATER ON THE FOREDECK. One system from the moment spray or sea comes over the bow until the water has run off the side. Visual only: the
// ship's motion is read, never changed.
//
// 1 LANDING   bowspray.js follows every sheet and drop that may meet the ship. The one that touches the deck ends there and hands its water over:
//             place, amount and speed relative to the deck. A few small drops jump up and fall again.
// 2 FLOW      A map of the forward deck, 76 x 28 cells of 0.5 m, holds the depth of water in every cell and its speed between the cells. Gravity
//             pulls it along the slope that pitch and roll give the deck at that moment, pressed harder or softer by the vertical motion of the bow and
//             pushed outward in a turn. Friction holds thin films back. Water cannot pass the breakwater, the gun base or the launchers unless it is
//             deeper than they are high. What leaves one cell arrives in the next, so none is lost or made.
// 3 LEAVING   Through the openings of the bow bulwark (OUT in wetship.js), or over it when it is deep. It then falls into the sea as streams, drops and streaks on the hull.
// 4 TRACE     The deck stays dark for about a minute where water has been.
// 5 MIST      Finest spray settles round the wet places, ever less with distance (about 5 m, EST), so damp paint fades into dry deck. At speed heavy spray is carried aft while the
//             ship runs on beneath it, and the deck rises 0.3 m towards the bow: that is why the foremost part stays dry in a moderate sea.
//
// The deck heights come from the model (middle of 25 points in a cell). EST: a crown of 1.8 % across the deck, which most ships have and the model does not show, how freely the openings let the water pass, how long the mooring openings pour, friction, amounts per drop and drying time are chosen
// by eye or are typical values. No drawing of the real drainage is public; the places are those of the openings in the model. The flow is a simplified shallow water calculation.
(function(root){
const NX=76,NZ=28,D=.5,X0=16,Z0=-7,N=NX*NZ,RAIL=6.3,cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const BED='AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKxKsKyK5K7K+K+LDLFLILFLKLFLHLGLFLBKrKAJUI5IQHoHBGWFtCICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAT3TxTPSySVQKQJQNQQQEPcO1OXNyNKMiL4LQKoKBJWIyIIHgGzFeCICICICICICICICICICICICICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcEbbUnURTyTLSlR/RcQ3QRPqOmObOVNVMtMGLfK0KMJlI+IWHVFxEOCICICICICICICICICICICICICICICICICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c2b1WKU3T7TUSxSLRoQ+P8OmObObOVNgM8MRLqLCKbJ0JEHrGGEhC8CICICICICICICICICICICICICICICICICICICICICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c2cBVeUuUGTgS9SSRQP8OmObObObObOVNHMgL5LRKpJkIAGZExDCCICICICICICICICICICICICICICICICICICICICICICICICdCICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c6c2cEayU6UUToSjRQP8OmObObObObObOVNWMvMHLVJ3ITGhExDCCICICICICICICICICICICICICICICID3D8CICICICICICICICICICdCICJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c6c6c2cDa+U8T3SjRQP8OmObObObObObObObOVM6LxKFIVGhExDCCICICICICICICICICICICICICICICICIEaEfCICICICICICICICICICICKCNCQCUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c6c6c6c2cBbHT3SjRQP8OmObObObObObObObObOVL4KFIVGhExDCCICICICICICICICICICICICICICICICICIE8E9CICICICICICICIDKCICJCNCQCVCXCbCfAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c6c6c6c6cybrT3SjRQP8OmObObObObObObObObObOVKFIVGjGjGjGvGvGvGvGvGvGvD6D6D6D6D6D6D6D6D6D6D6FCFCCICICICICICIDKCICJCNCQCUCXCbCfCiClCpAAAAAAAAAAAAAAAAAAAAjgc6c6c6c6c6c2brT3SjRQP8OmObObObObObObObObObObKFIVGjGjGjHJHJHJHJHJHJHJEUEUEUD6D6D6EYD6D6D6D6FDFICICICICICICICICICJCiCeCUCXCbCfCiClCpCtCwAAAAAAAAAAAAAAAAjgc6c6c6c6c6c2brT3SjRQP8OmObObObOzPQPQObObObObKFIVGjGjGjHJHJHJHJHJHJHJEUEUEUJ5KXKTKPKLJVD6D6D6FKFOCICIFUFXChCICICKCQCSCUCXCbCfCiClCpCtCwCzC3AAAAAAAAAAAAdzjgdDc6c6c6c2brT3SjRQP8OmObObSQTbTpT4SwObObObKFIVGjGjGjHJHJHJHJHJHJHJEUEUEUMMMwMwMwMjLoJ3D6D6D6FQFTCIFSFWCICICICJCNCQCUCXCbCfCiClCpCtCwCzC3DFFgAAAAAAAAdGjJjghvc6c6c2brT3SjRQP8OmObObTzT+T+T+T+SuObObKeIpGjGjGjHJHJHJHJHJHJHJD6D6D6MUMwMwMwMwMWK+JaD6D6D6FXFZCICICICICICJCNCQCUCXDQDQCiCmCpCtCwCzC3DFFgFhFjFvAAdGeXjdjgc6c6c2brT3SjRQP8OmObObTzT+VST+T+SuObObKeIpGjGjGjHJHJHJHJHJHJHJD6D6D6MUMwMwMwMwMWK+JaD6D6D6FXFZCICICICICICJCNCQCUCXDQDQCiClCpCtCwCzC3DFFgFhFjFvAAdGc6c6jgjgc6c2brT2SjRQP8OmObObSQTWVST4SmObObObKEITGjGjGjHJHJHJHJHJHJHJEUEUEUMIMwMwM8MgLkJzD6D6D6FQFTCIFSFWCICICICJCNCQCUCXCcCgCiClCpCtCwCzC3DFFgAAAAAAAAc6c6c6c6jgc6c2brT2SjRQP8OmObObObOzPQPQObObObObKEITGjGjGjHJHJHJHJHJHJHJEUEUEUJzKYKTKPKLJVD6D6D6FKFOCICIFUFXChCICICKCQCSCUCXCbCeCiClCpCtCwCzC3AAAAAAAAAAAAc6c6c6c6gyjgc2brUIS0RfQJOmObObObObObObObObObObKEITGjGjGjHJHJHJHJHJHJHJEUEUEUD6D6D6EYD6D6D6D6FDFICICICICICICICICICJCiCeCUCXCbCeCiClCpCtCwAAAAAAAAAAAAAAAAc6c6c6c6gSc6cybrT2SiRQP8OmObObObObObObObObObOVKEITGjGjGjGvGvGvGvGvGvGvD6D6D6D6D6D6D6D6D6D6D6FCFCCICICICICIDKCICICJCNCQCUCXCbCfCiClCpAAAAAAAAAAAAAAAAAAAAc6c6c6c6c6c2b7bDT2SiRQP8OmObObObObObObObObOVL2KEITGhExDCCICICICICICICICICICICICICICICICICIE8E9CICICICICIDKDKCICICJCNCQCVCXCbCeAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c6c6c2bwa6U8T2SiROP8OmObObObObObObObOVM6LxKXIkG4FFDCCICICICICICICICICICICICICICICICIEaEfCICICICICICICICICICICKCNCQCUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c6c2bta0U6UUTnSiROP8OmObObObObObOVNWMvMHLVJ3ITGhEwDCCICICICICICICICICICICICICICICID3D8CICICICICICICICICICICICJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c6c2bmVeUuUGTgS9SSROP6OmObObObObOVNHMgL5LRKpJkIAGZEwDCCICICICICICICICICICICICICICICICICICICICICICICOCICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAc6c2bjWKU3T7TUSxSLRoQ/P6OmObObOVNgM8MRLqLCKbJ0JEHrGGEhC8CICICICICICICICICICICICICICICICICICICICICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcEbbUnURTyTLSlR/RcQ3QRPrOmObOVNVMtMGLfK0KMJlI+IWHVFxEOCICICICICICICICICICICICICICICICICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAT3TxTPSySVQJQJQMQQQEPcO1OXOVNKMiL4LQKoKBJWIyIIHgGzFeCICICICICICICICICICICICICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKvKzKzK2K4K6K9LDLBLGLJLKLGLILGLELCKrKAJUI4IQHoHAGWFtCICICIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const bed=new Float32Array(N),IN=new Uint8Array(N);{const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',m={};for(let i=0;i<64;i++)m[A[i]]=i;for(let k=0;k<N;k++){const n=m[BED[2*k]]*64+m[BED[2*k+1]];bed[k]=n?4.5+n*.005:-9;IN[k]=n?1:0}}
// for every column the last deck cell on each side
const EDGE=[new Int16Array(NX).fill(-1),new Int16Array(NX).fill(-1)];for(let i=0;i<NX;i++){for(let j=0;j<NZ;j++)if(IN[j*NX+i]){EDGE[0][i]=j;break}for(let j=NZ;j--;)if(IN[j*NX+i]){EDGE[1][i]=j;break}}
// openings in the bulwark: OUT from wetship.js. g: how freely the water leaves at each column (1: as over an open edge half a metre wide). Everywhere else the bulwark is closed. o: the opening it falls from
const gaps=OUT=>{const g=new Float32Array(NX),o=new Uint8Array(NX);for(let i=0;i<NX;i++){const X=X0+(i+.5)*D;let b=99;OUT.forEach((a,k)=>{const d=Math.abs(X-a[0]);if(d<b){b=d;o[i]=k}});if(X<29||X>52.5)continue;const a=OUT[o[i]];g[i]=b<a[1]/2+.1?1:0}return{g,o}};
// cells that hold no water of their own but stand beside deck that does (walls, bulwark): they show the water at their foot, so no dry line is left there
const NEAR=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,l=[];for(let r=1;r<3&&!l.length;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const I=i+a,J=j+b;if(I<0||J<0||I>=NX||J>=NZ)continue;const n=J*NX+I;if(IN[n]&&(!IN[k]||bed[k]-bed[n]>.25)&&bed[n]<9.5)l.push(n)}if(l.length)NEAR.push([k,l])}
const MINH=3e-4; // m, a film this thin is held by the paint
function make(OUT){const h=new Float32Array(N),fo=new Float32Array(N),inb=new Float32Array(N),inf=new Float32Array(N),u=new Float32Array(N),v=new Float32Array(N),u1=new Float32Array(N),v1=new Float32Array(N),dh=new Float32Array(N),df=new Float32Array(N),k_=new Float32Array(N),damp=new Float32Array(N),mist=new Float32Array(N),mis2=new Float32Array(N),hit=new Float32Array(N),
  out=[new Float32Array(NX),new Float32Array(NX)],os=[new Float32Array(NX),new Float32Array(NX)],qo=[new Float32Array(NX),new Float32Array(NX)],{g:gap,o:near}=gaps(OUT),d=new Float32Array(N*8),st={in:0,out:0,dry:0,wet:0,max:0,awake:false,on:0};let rest=0,md=0;
 // heights of the deck: null outside the ship
 const cell=(X,Z)=>{const i=Math.floor((X-X0)/D),j=Math.floor((Z-Z0)/D);if(i<0||j<0||i>=NX||j>=NZ)return-1;const k=j*NX+i;return IN[k]?k:-1};
 const add=(k,m,f)=>{inb[k]+=m;inf[k]+=m*f;st.in+=m*D*D;st.awake=true;rest=0};
 return{h,fo,damp,mist,bed,IN,EDGE,out:os,gap,near,data:d,state:st,NX,NZ,D,X0,Z0,cell,
  // water arrives: vol m3, spread over radius r, ru rv its speed over the deck, f how white it is
  land(X,Z,vol,r,ru,rv,f){const c=cell(X,Z);if(c<0)return false;const R=Math.ceil(r/D),ci=c%NX,cj=c/NX|0;let s=0;const L=[];for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const i=ci+a,j=cj+b;if(i<0||j<0||i>=NX||j>=NZ)continue;const k=j*NX+i;if(!IN[k]||bed[k]>bed[c]+.25)continue;const x=X0+(i+.5)*D-X,z=Z0+(j+.5)*D-Z,w=Math.exp(-(x*x+z*z)/(r*r*.55+.08));if(w>.02){s+=w;L.push(k,w)}}
   for(let n=0;n<L.length;n+=2){const k=L[n],m=Math.min(vol*L[n+1]/(s*D*D),Math.max(0,.12-h[k]-inb[k])),q=m/(h[k]+inb[k]+m+2e-4);add(k,m,f);hit[k]=Math.min(1,hit[k]+m*160);const i=k%NX;
    u[k]+=(ru-u[k])*q*.5;if(i>0)u[k-1]+=(ru-u[k-1])*q*.5;v[k]+=(rv-v[k])*q*.5;if(k>=NX)v[k-NX]+=(rv-v[k-NX])*q*.5}
   return true},
  // p: pitch, roll (rad), g: pull towards the deck, ay: sideways push m/s2. sea(side,i): height of the sea in ship axes at column i. us: ship speed
  step(dt,p,sea,us){const g=p.g;
   for(const s of[0,1])for(let i=26;i<72;i++){const j=EDGE[s][i];if(j<0)continue;const he=sea(s,X0+(i+.5)*D)-RAIL+.1;if(he<=0)continue;const k=j*NX+i,m=Math.min(.4*Math.pow(Math.min(he,1),1.5)*dt/D,Math.max(0,.14-h[k]-inb[k]));if(m<=0)continue;
     const q=m/(h[k]+m+1e-3),sd=s?-1:1;add(k,m,.8);hit[k]=Math.min(1,hit[k]+dt*4);u[k]+=(-us*.55-u[k])*q;const kv=s?k-NX:k;v[kv]+=(sd*1.6-v[kv])*q}
   if(!st.awake)return false;
   const ki=1-Math.exp(-dt/.07),gx=g*p.pitch,gz=g*p.roll-(p.ay||0);let wet=0,mx=0,on=0;
   for(let k=0;k<N;k++){if(inb[k]>0){const m=inb[k]*ki;h[k]+=m;inb[k]-=m;const f=inf[k]*ki;fo[k]+=f;inf[k]-=f;if(inb[k]<1e-7)inb[k]=inf[k]=0}}
   // speeds between the cells
   const face=(k,n,w,a,o1,o2,o3,o4,tilt)=>{ // a own speed, o1/o2 the speed before and behind, o3/o4 beside
    const A=bed[k]+h[k],B=bed[n]+h[n],hf=Math.max(A,B)-Math.max(bed[k],bed[n]);if(hf<=MINH)return 0;
    let s=a-dt/D*(a>0?a*(a-o1):a*(o2-a))-dt/D*(w>0?w*(a-o3):w*(o4-a));s-=dt*(g*cl((B-A)/D,-2,2)+tilt);const t=Math.max(hf,8e-4);return cl(s/(1+dt*(.005*Math.abs(s)/t+3e-6/(t*t))),-4.5,4.5)};
   for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(!IN[k]){u1[k]=v1[k]=0;continue}
    if(i<NX-1&&IN[k+1]&&(h[k]>MINH||h[k+1]>MINH)){const w=.25*(v[k]+v[k+1]+(j?v[k-NX]+v[k-NX+1]:0));u1[k]=face(k,k+1,w,u[k],i?u[k-1]:0,u[k+1],j?u[k-NX]:0,j<NZ-1?u[k+NX]:0,gx)}else u1[k]=0;
    if(j<NZ-1&&IN[k+NX]&&(h[k]>MINH||h[k+NX]>MINH)){const w=.25*(u[k]+u[k+NX]+(i?u[k-1]+u[k+NX-1]:0));v1[k]=face(k,k+NX,w,v[k],j?v[k-NX]:0,v[k+NX]||0,i?v[k-1]:0,i<NX-1?v[k+1]:0,gz-g*.018*cl((Z0+(j+1)*D)/1.5,-1,1))}else v1[k]=0}
   u.set(u1);v.set(v1);
   // what each cell gives away, never more than it holds
   const give=(k,n,s)=>s>0?s*Math.max(0,Math.min(h[k]-MINH,bed[k]+h[k]-Math.max(bed[k],bed[n])))*dt/D:0;
   dh.fill(0);df.fill(0);
   for(const s of[0,1])for(let i=0;i<NX;i++){qo[s][i]=0;const j=EDGE[s][i];if(j<0)continue;const k=j*NX+i,H=h[k];if(H<=MINH)continue;
     // out through the openings (speed from depth and slope towards the side), and over the top
     const X=X0+(i+.5)*D,sd=s?1:-1,dn=Math.max(0,-sd*gz),wall=X>29&&X<52.5,top=bed[k]+H-RAIL,vk=s?(j?v[k-NX]:0):-v[k];let q=wall?gap[i]*Math.sqrt(2*g*H*.35+dn*.8+vk*vk*.3)*Math.max(0,H-MINH):Math.sqrt(g*H*.5+dn*.8)*(H-MINH);if(wall&&top>0)q+=1.2*Math.pow(top,1.5);qo[s][i]=q*dt/D}
   for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;k_[k]=1;if(h[k]<=MINH)continue;let o=give(k,k+1,u[k]);if(i)o+=give(k,k-1,-u[k-1]);o+=give(k,k+NX,v[k]);if(j)o+=give(k,k-NX,-v[k-NX]);if(EDGE[0][i]===j)o+=qo[0][i];if(EDGE[1][i]===j)o+=qo[1][i];if(o>h[k]*.9)k_[k]=h[k]*.9/o}
   const move=(k,n,s)=>{if(s===0)return;const a=s>0?k:n,b=s>0?n:k,m=give(a,b,Math.abs(s))*k_[a];if(m<=0)return;const f=m*fo[a]/h[a];dh[a]-=m;dh[b]+=m;df[a]-=f;df[b]+=f};
   for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(!IN[k])continue;if(u[k]!==0)move(k,k+1,u[k]);if(v[k]!==0)move(k,k+NX,v[k])}
   const kq=Math.min(1,dt/.12);for(const s of[0,1])for(let i=0;i<NX;i++){const j=EDGE[s][i];let q=0;if(j>=0&&qo[s][i]>0){const k=j*NX+i,m=qo[s][i]*k_[k];dh[k]-=m;df[k]-=m*fo[k]/h[k];st.out+=m*D*D;q=m*D/dt}os[s][i]+=(q-os[s][i])*kq} // m2/s for each metre of side
   // thin films dry out, white water clears
   const kf=Math.exp(-dt/2.2),kd=dt/55,kh=Math.exp(-dt/.35);
   for(let k=0;k<N;k++){if(!IN[k])continue;let H=h[k]+dh[k];if(H>0){const e=Math.min(H,dt*(3.5e-5+H*.012));st.dry+=e*D*D;H-=e}h[k]=H>1e-7?H:0;on+=H;let F=(fo[k]+df[k])*kf;if(H>.004){const a=u[k],b=v[k],s=a*a+b*b;if(s>.6)F+=(Math.min(.75,s*.16)*H-F>0?1:0)*(Math.min(.75,s*.16)*H-F)*Math.min(1,dt*1.6)}fo[k]=H>1e-7?cl(F,0,H):0;hit[k]*=kh;damp[k]=Math.max(damp[k]-kd,cl(H*900-.1));if(H>MINH||inb[k]>0)wet++;if(damp[k]>mx)mx=damp[k]}
   // damp paint fades out into the dry deck: each place takes a little less than its neighbours have on average
   for(let k=0;k<N;k++)if(mist[k]>0)mist[k]=Math.max(0,mist[k]-kd);
   for(md=Math.min(md+dt,.4);md>=.1;md-=.1){for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(!IN[k]||bed[k]>7){mis2[k]=0;continue}let a=0,n=0;const q=c=>{if(IN[c]&&bed[c]<=7){a+=Math.max(mist[c],damp[c]*.65);n++}};if(i)q(k-1);if(i<NX-1)q(k+1);if(j)q(k-NX);if(j<NZ-1)q(k+NX);mis2[k]=n?Math.max(mist[k],a/n*.9965-.0004):0}mist.set(mis2)}
   st.wet=wet;st.on=on*D*D;st.max=mx;if(!wet&&mx<=0){rest+=dt;if(rest>1){st.awake=false;h.fill(0);u.fill(0);v.fill(0);hit.fill(0);mist.fill(0)}}return true},
  // for the picture. Lower half: depth m, white part, speed along x and z. Upper half: damp paint, height of the water surface, fresh impact
  pack(){const M=N*4;for(let k=0;k<N;k++){const o=k*4,H=h[k],i=k%NX;d[o]=H;d[o+1]=H>1e-5?fo[k]/H:0;d[o+2]=.5*(u[k]+(i?u[k-1]:0));d[o+3]=.5*(v[k]+(k>=NX?v[k-NX]:0));d[M+o]=Math.max(damp[k],mist[k]);d[M+o+1]=IN[k]?bed[k]+H:5.2;d[M+o+2]=hit[k];d[M+o+3]=0}
   for(const[k,l]of NEAR){if(h[k]>5e-4)continue;let b=l[0];for(const n of l)if(h[n]>h[b])b=n;const o=k*4,q=b*4;d[o]=d[q];d[o+1]=d[q+1];d[o+2]=d[q+2]*.5;d[o+3]=d[q+3]*.5;d[M+o]=Math.max(IN[k]?damp[k]:0,mist[b],d[M+q]);if(damp[k]<.05||!IN[k])d[M+o+1]=d[M+q+1];d[M+o+2]=d[M+q+2]}
   return d},
  volume(){let s=0;for(let k=0;k<N;k++)s+=(h[k]+inb[k])*D*D;return s},clear(){for(const a of[h,fo,inb,inf,u,v,damp,mist,hit,os[0],os[1]])a.fill(0);st.awake=false}}}
if(typeof module!=='undefined'){module.exports={make,NX,NZ,D,X0,Z0,bed,IN,EDGE};return}

root.DECKWATER=function(o){const{height}=o,OUT=WETSHIP.OUT,NO=OUT.length,W=make(OUT),flow=new Float32Array(NO*2),slosh=new Float32Array(NO*2),half=THREE.DataUtils.toHalfFloat,H16=new Uint16Array(N*8),tex=new THREE.DataTexture(H16,NX,NZ*2,THREE.RGBAFormat,THREE.HalfFloatType);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
 // the shape of the deck alone, for the spray
 const bt=new THREE.DataTexture(Float32Array.from(bed,y=>y),NX,NZ,THREE.RedFormat,THREE.FloatType);bt.minFilter=bt.magFilter=THREE.NearestFilter;bt.needsUpdate=true;
 let q_=1234;const rnd=()=>{q_=(q_+0x6D2B79F5)|0;let t=Math.imul(q_^q_>>>15,1|q_);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; // own numbers: other effects keep theirs
 const acc={y:null,v:0,a:0,p:0,pv:0,pa:0};let bow=null,E=null,lag=0,wasAwake=true,tok=0;const stat={landings:0,volume:0,splash:0,runoff:0};
 WETSHIP.deck.value=tex;WETSHIP.clock.value=0;
 const yl=[new Float32Array(18),new Float32Array(18)],sea=(s,X)=>{const t=cl((X-16)/2,0,16.999),i=t|0;return yl[s][i]+(yl[s][i+1]-yl[s][i])*(t-i)};
 // one lump or drop of water that falls from the edge at place X on side sd, y: height on the ship, f: strength of the flow, ou: speed outward
 const pour=(e,X,sd,y_,f,ou)=>{const l_=bow.B(X,y_)+.08,px=e.x+e.fx*X-e.fz*sd*l_,pz=e.z+e.fz*X+e.fx*sd*l_,y=e.s.h+X*e.s.pitch+sd*l_*e.s.roll+y_,sl=height(px,pz),dy=y-sl;if(dy<.5)return;const fw=e.us*.94,vy=acc.v+X*acc.pv-.1-.3*rnd(),life=(vy+Math.sqrt(Math.max(vy*vy+19.62*dy,.01)))/9.81*1.05,lump=rnd()<.25+.45*f;stat.runoff++;
  bow.emit(px,y,pz,e.fx*fw-e.fz*(sd*ou+e.sw),vy,e.fz*fw+e.fx*(sd*ou+e.sw),life,lump?.16+.2*rnd()+.26*f:.12+.2*rnd(),lump?.2+.3*f+.12*rnd():.25+.3*rnd(),lump?.12+.25*rnd():1,sl,sl);if(rnd()<.2)bow.falls.push([bow.now()+life,px+e.fx*fw*life,pz+e.fz*fw*life,.5+.4*f,.08+.06*f])};
 const api={W,tex,bt,stat,flow,bind(b){bow=b},
  // height of the ship's upper surface below a point, in ship axes. -99 beside the ship
  under(X,Z){const k=W.cell(X,Z);return k<0?-99:bed[k]},
  // one sheet or drop has touched. (X,Z) place, kind, size, strength, r* speed over the deck, t moment
  hit(X,Z,y,kind,size,str,ru,ry,rv,t){WETSHIP.land(X,Z,(kind<.5?.06:.02)*size*str);if(y>7)WETSHIP.side(X,Z>0?1:0,y-1.5,y+1,.04*size*str);const vol=(kind<.5?.009:.0035)*size*size*str/(1+W.state.on/2.5);if(!W.land(X,Z,vol,kind<.5?.35+.35*size:.3,ru*.55,rv*.55,kind<.5?.62:.4))return;stat.landings++;stat.volume+=vol;const e=E,sp=Math.hypot(ru,ry,rv);
   bow.fell(size*size*str*.12);if(e.D>420)return;
   // small splash: a low flat burst and a few drops that jump, thrown on in the direction of the water. A limited supply every second
   const P=cl(size*str*sp/9,0,1.6),want=(kind<.5?4:1.1)*P*(e.D<160?1:.5);let n=(want|0)+(rnd()<want%1?1:0);const vy=acc.v+X*acc.pv;
   while(n-->0&&tok>=1){tok--;stat.splash++;const flat=kind<.5&&rnd()<.45,an=rnd()*6.283,o_=(.4+1.1*rnd())*(.5+P),vx=ru*.28+Math.cos(an)*o_,vz=rv*.28+Math.sin(an)*o_,up=(flat?.5+.5*rnd():.8+1.7*rnd()*(.4+P)),s=flat?.35+.45*size*rnd():.12+.22*rnd(),wv=e.us,X_=X+(rnd()-.5)*size*.5,Z_=Z+(rnd()-.5)*size*.5,life=flat?.2+.16*rnd():up*.204+.1;
    bow.emit(e.x+e.fx*X_-e.fz*Z_,e.s.h+X_*e.s.pitch+Z_*e.s.roll+y+.06,e.z+e.fz*X_+e.fx*Z_,e.fx*(wv+vx)-e.fz*(vz+e.sw),up+vy*.9,e.fz*(wv+vx)+e.fx*(vz+e.sw),life,s,flat?.26+.16*rnd():.3+.3*rnd(),flat?.25:1,-99,-99)}},
  begin(dt,e){E=e;e.us=e.kn*.5144;e.sw=e.sway||0;e.D=Math.hypot(o.cam.position.x-e.x,o.cam.position.y,o.cam.position.z-e.z);
   const k=Math.min(1,dt/.12),a=acc;if(a.y===null){a.y=e.s.h;a.p=e.s.pitch}const v=(e.s.h-a.y)/dt,p=(e.s.pitch-a.p)/dt;a.y=e.s.h;a.p=e.s.pitch;const ov=a.v,op=a.pv;a.v+=(v-a.v)*k;a.pv+=(p-a.pv)*k;a.a+=((a.v-ov)/dt-a.a)*k;a.pa+=((a.pv-op)/dt-a.pa)*k;tok=Math.min(26,tok+dt*110)},
  step(dt,e){WETSHIP.clock.value=(WETSHIP.clock.value+dt/Math.max(1,(e.tc||1)/3))%4096; // the fine pattern never runs faster than three times real speed
   for(const s of bow.contact.S)yl[s.side>0?1:0][s.i]=s.wet>.02?s.yl:-9;
   lag+=dt;if((e.tc||1)>5&&lag<.055)return;const d_=lag;lag=0;
   if(!W.step(d_,{pitch:e.s.pitch,roll:e.s.roll,g:cl(9.81+acc.a+38*acc.pa,3,18),ay:e.us*(e.yaw||0)},sea,e.us)){WETSHIP.fall.fill(0);return}
   // WHAT LEAVES THE SHIP. The flow over a stretch of deck edge falls from the opening it leads to: as a stream from the lip, as drops torn off it and as streaks on the plating.
   // The mooring openings lie higher: they pour when the sea has stood against them, or when water is thrown against the bulwark, and run dry within seconds.
   const T=WETSHIP.fall,far=e.D>500;for(const s of[0,1]){const sd=s?1:-1;for(let k=0;k<NO;k++)flow[k*2+s]=0;
    for(let i=26;i<73;i++){const q=W.out[s][i];if(q<2e-5)continue;const c=EDGE[s][i]*NX+i,X=X0+(i+.5)*D;if(W.h[c]+bed[c]<=RAIL){flow[W.near[i]*2+s]+=q*D;continue}
     if(far)continue;let n=Math.min(26,q*900)*d_;n=(n|0)+(rnd()<n%1?1:0);while(n-->0)pour(e,X+(rnd()-.5)*D,sd,RAIL+.05,cl(q*25),.35+rnd()*(.5+1.2*cl(q*25)))}
    {const a=flow[s],b=flow[2+s],m=(a+b)*.3;flow[s]=a*.4+m;flow[2+s]=b*.4+m} // the two mooring openings lie close together and share what reaches them
    for(let k=0;k<NO;k++){const o=OUT[k],j=k*2+s,up=sea(s,o[0])-o[2],i=Math.floor((o[0]-X0)/D),c=EDGE[s][i]*NX+i,hit=W.damp[c]>0?Math.min(1,W.h[c]*7):0;slosh[j]=Math.max(slosh[j]*Math.exp(-d_/1.5),cl(up/.5),o[1]>1?hit*.45:0);
     const lean=cl(1+sd*-e.s.roll*5,.35,1.8),Q=flow[j]=up>0?0:flow[j]+.034*o[1]*slosh[j]*lean,f=1-Math.exp(-Q/.02);T[j]+=(f-T[j])*Math.min(1,d_/.12);if(far||Q<2e-4)continue;
     let n=(8+150*f)*f*1.4*d_;n=(n|0)+(rnd()<n%1?1:0);while(n-->0){const v=rnd();pour(e,o[0]+(rnd()-.5)*o[1]*.92,sd,o[3]>.3&&v<.3*f+.1*slosh[j]?o[2]+.42:o[2]+.02,f,.25+f*(1.1+.9*rnd()))}}}},
  // once a picture, only while there is something to show
  draw(){const a=W.state.awake;if(!a&&!wasAwake)return;wasAwake=a;if(!a)W.damp.fill(0);const d=W.pack();for(let i=0;i<d.length;i++)H16[i]=d[i]===0?0:half(d[i]);tex.needsUpdate=true}};
 return api};
})(typeof window!=='undefined'?window:globalThis);
