// THE ANCHOR POCKETS. A hole in each side of the bow (44.1 m forward of midships, 3.5 to 4.7 m above the design waterline, tools/ship-model/deck.js) with the anchor in it and the mouth of the hawse
// pipe behind it. When a wave reaches the hole:
//   BLOW   the water that rams into it finds no way on and is thrown out again: outward, up and a little ahead, the harder the faster hull and sea close in on each other;
//   FILL   pocket and pipe fill with water and foam as far as the sea stands over the hole; splashes that strike the opening bring some too;
//   DRAIN  when the sea falls away it pours out over the lower lip, first as a sheet, then as threads, within one to three seconds. The side falls back below the hole, so most of it falls free into the sea.
// Visual only. EST: amounts, speeds and times are chosen by eye; no drawing of the real pocket is known.
window.ANCHORS=function({bow,height,cam}){const X=44.14,Y0=3.47,Y1=4.71,W=1.7,uni=WETSHIP.anchor.value,st=[0,1].map(()=>({q:0,cover:0,f:0,blow:0,p:0,over:false})),cl=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
 let s_=9137;const rnd=()=>{s_=(s_+0x6D2B79F5)|0;let t=Math.imul(s_^s_>>>15,1|s_);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},many=v=>(v|0)+(rnd()<v%1?1:0);let hy=null,vy=0;const stat={blows:0,drops:0};
 return{state:st,stat,
  step(dt,e){const p=e.s,yy=p.h+X*p.pitch;if(hy===null)hy=yy;vy+=((yy-hy)/dt-vy)*Math.min(1,dt/.1);hy=yy;const us=e.kn*.5144,sw=e.sway||0,D=Math.hypot(cam.position.x-e.x,cam.position.y,cam.position.z-e.z),lod=D<260?1:D<600?.45:0,S=bow.contact.S;
   for(const k of[0,1]){const a=st[k],sd=k?1:-1,o=k?18:0,c=S[o+14],d=S[o+15],m=(X-44)/2,yl=c.wet<.02&&d.wet<.02?-9:c.yl+(d.yl-c.yl)*m,rate=c.rate+(d.rate-c.rate)*m,vn=c.vn+(d.vn-c.vn)*m,co=cl((yl-Y0)/(Y1-Y0));
    // speed at which the sea comes into the opening: rise of the water at the side and the push of the hull
    const v=Math.max(0,rate)+.45*vn;if(co>.06&&!a.over){a.over=true;a.p=cl((v-1.4)/6.5);a.blow=a.p>0?.28:0;if(a.p>.08)stat.blows++}else if(co<=0)a.over=false;
    const wash=WETSHIP.hitAt(k,X,4.1);a.q=co>a.q?a.q+(co-a.q)*(1-Math.exp(-dt/.09)):Math.max(co,a.q-dt*(.22+.75*Math.sqrt(a.q)));a.q=Math.min(1,a.q+wash*dt*.8);a.f=Math.max(a.f*Math.exp(-dt/1.6),cl(co*2)*cl(.35+v*.2),cl(wash*.8));a.cover=co;
    const run=a.q>co+.02?a.q:0,out=k?'y':'x';uni[out]+=(run-uni[out])*Math.min(1,dt/.1);uni[k?'w':'z']=Math.max(a.f,a.q*.7);if(!lod)continue;
    const b=(y)=>bow.B(X,y),place=(x,y,l,sp,up,ah,life,size,str,kind)=>{const L=b(y)+l,px=e.x+e.fx*x-e.fz*sd*L,pz=e.z+e.fz*x+e.fx*sd*L,py=p.h+x*p.pitch+sd*L*p.roll+y,sl=height(px,pz);if(kind<2&&py<sl-.4)return;const fw=us*ah,lf=life||(up+Math.sqrt(Math.max(up*up+19.62*Math.max(.2,py-sl),.01)))/9.81*1.05;stat.drops++;
      bow.emit(px,py,pz,e.fx*fw-e.fz*(sd*sp+sw),up,e.fz*fw+e.fx*(sd*sp+sw),lf,size,str,kind,sl,sl)};
    // the blow
    if(a.blow>0){a.blow-=dt;const P=a.p;for(let n=many((60+420*P)*P*dt*lod*2.2);n--;){const r=rnd(),x=X+(rnd()-.5)*W,y=Y0+.3+rnd()*1.1,sheet=rnd()<.55,up=(1.2+6.8*P*r)*(.55+.6*rnd());place(x,y,.1+.2*rnd(),(1.8+5.4*P*rnd())*(1.1-.4*r),up,.45+.4*rnd(),0,sheet?.35+.75*rnd()*(.6+P):.25+.5*rnd(),sheet?.4+.3*rnd():.6+.4*rnd(),sheet?.12*rnd():1)}
     if(rnd()<9*P*dt*lod)place(X,Y1-.4,.5,1.5+2*P,1.5+3*P,.5,.9+.8*rnd(),1.1+1.4*rnd()*(.5+P),.2,2);if(rnd()<20*dt){const L=b(Y0)+1+rnd()*1.5;bow.falls.push([bow.now()+.5,e.x+e.fx*X-e.fz*sd*L,e.z+e.fz*X+e.fx*sd*L,.8+P,.1+.12*P])}}
    // slopping in the mouth while the surface stands in the opening
    if(co>.05&&co<.95&&v>.5)for(let n=many(16*cl(v/4)*dt*lod);n--;)place(X+(rnd()-.5)*W,Y0+co*(Y1-Y0)+.1,.08,.8+1.4*rnd(),1+1.8*rnd(),.7,0,.18+.35*rnd(),.4+.3*rnd(),rnd()<.5?.2:1);
    // pouring out over the lower lip
    if(run>.02)for(let n=many((14+150*run)*Math.pow(run,.8)*dt*lod);n--;){const x=X+(rnd()-.5)*W*(.55+.45*run),lump=rnd()<.35+.35*run;place(x,Y0+.03+.12*run*rnd(),.04,.35+(1.5*run+.3)*rnd(),vy-.15-.4*rnd(),.95,0,lump?.16+.22*rnd()+.22*run:.12+.2*rnd(),lump?.28+.32*run:.35+.3*rnd(),lump?.12+.25*rnd():1)}}}}};
