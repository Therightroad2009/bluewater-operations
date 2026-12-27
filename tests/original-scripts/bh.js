// numbers for the bow spray: node bh.js <game dir> <sea step> <orders...>   (nothing is drawn; heights follow the same formula as the shader)
const fs=require('fs');const [,,dir,sea,...ords]=process.argv;process.env.W=160;process.env.H=90;
let s=fs.readFileSync(__dirname+'/h.js','utf8').replace("const [,,dir,out,...want]=process.argv","const dir=process.argv[2],out='/tmp/bh"+sea+ords[0]+"',want=['T']").replace("const V=require('./views.js');",`const V={T:${`()=>{window.__pre=0;R.render=()=>{};E.auto=false;E.go('storm',0);E.setSea(${sea});__step(5);const out=[];
 let m;scene.traverse(q=>{if(q.geometry&&q.geometry.attributes.pa)m=q});const pa=m.geometry.attributes.pa.array,va=m.geometry.attributes.va.array,ca=m.geometry.attributes.ca.array,N=pa.length/4,U=m.material.uniforms,vp=new Float64Array(N).fill(-1),da=m.geometry.attributes.da.array;
 for(const o of [${ords}]){order=o;const sp=[-3,0,3.6,6,8,10,12][o];phys.s.psi=E.sea.from*Math.PI/180;phys.s.u=sp;__step(600);phys.s.psi=E.sea.from*Math.PI/180;
 let mx=0,mr=0,over=0,rail=0,cnt=0,bad=0,outF=0,outN=0,tog=0,fast=0,sheets=0,inside=0,live=0,lv=0,us=0,f0=0,hits=0,hot=false,re=0,reN=0,since=99,outRun=0;const last=bow.state.C.S.map(c=>[c.on,0]);
 const FR=2400;for(let i=0;i<FR;i++){__step(1);const Q=phys.pose(),st=bow.state,now=U.now.value,k=st.C.S;us+=phys.s.u/FR;
  k.forEach((c,j)=>{const l=last[j];l[1]++;if(c.on!==l[0]){tog++;if(l[1]<15)fast++;l[0]=c.on;l[1]=0}});sheets+=st.fresh-f0;const fresh=st.fresh-f0;f0=st.fresh;
  if(st.out){outF++;outRun++;if(fresh){for(let j=0;j<N;j++)if(pa[j*4+3]===now&&ca[j*4+3]<.5){const X=pa[j*4]-Q.x,Z=pa[j*4+2]-Q.z;if(X*Math.sin(Q.psi)-Z*Math.cos(Q.psi)>43)outN++}}}else{if(outRun>15){re++;since=0;}outRun=0}
  if(since<75){since++;if(since===75&&hits>0)reN++;hits+=fresh}else hits=0;
  if(i%4===0){lv=0;const offx=0,offy=0,wx=U.wnd.value.x,wz=U.wnd.value.y;for(let j=0;j<N;j++){const a=now-pa[j*4+3],L=va[j*4+3];if(a<=0||a>=L)continue;lv++;const kd=ca[j*4+3],kk=kd<.5?.32:kd<1.5?.5:1.5,gr=kd<1.5?9.81:1.6,E_=Math.exp(-kk*a),vt=gr/kk,h=(1-E_)/kk;
   const X=pa[j*4]+offx-da[j*4+2]+wx*a+(va[j*4]-wx)*h-Q.x,Y=pa[j*4+1]+(va[j*4+1]+vt)*h-vt*a,Z=pa[j*4+2]+offy-da[j*4+3]+wz*a+(va[j*4+2]-wz)*h-Q.z,f=X*Math.sin(Q.psi)-Z*Math.cos(Q.psi),sd=X*Math.cos(Q.psi)+Z*Math.sin(Q.psi);
   const y=Y-Q.h-f*Q.pitch-sd*Q.roll;const tt=a/L,sz=ca[j*4]*(kd<.5?.55+1.25*Math.sqrt(tt):kd<1.5?.8+.5*tt:.6+1.6*tt)*.5;mx=Math.max(mx,y);mr=Math.max(mr,y+sz);cnt++;if(y>13.7)over++;if(y>6.8)rail++;if(kd<.5&&f>16&&f<50&&y<6.5&&Math.abs(sd)<HB_(f,y)-.4)inside++}live=Math.max(live,lv)}}
 out.push('sea ${sea} order '+o+' '+(us*1.944).toFixed(1)+'kn hs '+E.sea.hs?.toFixed?.(1)+' | top '+mx.toFixed(1)+' m, edge '+mr.toFixed(1)+' m, >13.7 m '+(100*over/Math.max(1,cnt)).toFixed(2)+'%, >rail '+(100*rail/Math.max(1,cnt)).toFixed(1)+'%, centres in hull '+(100*inside/Math.max(1,cnt)).toFixed(1)+'% | sheets/s '+(sheets/32).toFixed(0)+', most alive '+live+' | bow clear '+outF+' fr, sheets there '+outN+' | re-entries '+re+', with burst '+reN+' | contact changes '+tog+', under 0.2 s '+fast)}
 console.warn('\\n'+out.join('\\n'))}`}};`);
const {B}=require(dir+'/bowspray.js');s=s.replace("R.render=()=>{};E.auto","R.render=()=>{};E.auto");s=s.replace("const HBX=0",'');
// hand the hull table to the page
const T=[];for(let x=10;x<=54;x++){const r=[];for(let y=-4;y<=12;y++)r.push(+B(x,y).toFixed(2));T.push(r)}
s=s.replace("await p.addInitScript(","await p.addInitScript(()=>{const T="+JSON.stringify(T)+";window.HB_=(x,y)=>T[Math.max(0,Math.min(44,Math.round(x)-10))][Math.max(0,Math.min(16,Math.round(y)+4))]});await p.addInitScript(").replace("slice(0,1500)","slice(0,6000)").replace(/await p\.screenshot\([^)]*\);/,'').replace("__step(window.__pre??150);R.render=rr;__step(3);fin();","").replace("__step(1);fin();a.push","a.push");
module._compile(s,__dirname+'/h.js');
