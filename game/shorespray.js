// WAVES AGAINST THE SHORE. Splashes where a wave really arrives: at rocks, on open beaches and on the outer edge of the reef. Nothing sprays by itself.
// Every place on the shore (one per 10 m, measured) meets each wave once, at its own moment. How strong the hit is follows the wave height that gets there
// (shelter map), how rocky the place is and how squarely the wave meets it. The particles are the ones of the bow spray: one fixed store, one drawing call.
window.SHORESPRAY=function(o){const{U,cam,bow,islands}=o,rnd=Math.random,NEAR=1300,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 // slow noise, the same for the same place and wave
 const h1=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},n2=(x,z,k)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(a,b)=>h1(a+k*17.3,b-k*5.7);return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
 let P=[],tile=null,lx=1e9,lz=1e9,last=0;
 const collect=t=>{P=[];const c=cam.position,X=t.X+t.w/2,Z=t.Z+t.h/2,I=islands(),R2=NEAR*NEAR;
  const add=(x,z,rock,mang,reef)=>{const d=(x-c.x)**2+(z-c.z)**2;if(d>R2)return;let gx=0,gz=0;if(!reef){gx=I.shore(x+12,z)-I.shore(x-12,z);gz=I.shore(x,z+12)-I.shore(x,z-12);const l=Math.hypot(gx,gz);if(l<4)return;gx/=l;gz/=l}
   P.push({x,z,rock,mang,reef,gx,gz,ph:n2(x/140,z/140,1)*1.6+n2(x/33,z/33,2)*.35})};
  const s=t.shore,q=t.crest;for(let i=0;i<s.length;i+=4)add(X+s[i],Z+s[i+1],s[i+2]/100,s[i+3]/100,0);for(let i=0;i<q.length;i+=2)add(X+q[i],Z+q[i+1],.5,0,1);
  tile=t;lx=c.x;lz=c.z};
 let count=0;
 return{get points(){return P.length},get count(){return count},
  step(dt,hs){const I=islands(),t=I&&I.near,c=cam.position,ph=U.surfp.value.x;if(!t||!t.shore||dt<=0||hs<.12||c.y<0||c.y>700){last=ph;return}
   if(t!==tile||Math.hypot(c.x-lx,c.z-lz)>70)collect(t);const d_=ph-last;last=ph;if(d_<=0||d_>.6||!P.length)return;const wx=U.sdir.value.x,wz=U.sdir.value.y;let left=240;
   for(const p of P){const a=ph+p.ph,id=Math.floor(a);if(id===Math.floor(a-d_)||p.mang>.4)continue;const far=Math.hypot(p.x-c.x,p.z-c.z);
    // sdir points where the waves go; gx, gz points out to sea
    const Hb=Math.min(hs*I.shelter(p.x+p.gx*30,p.z+p.gz*30),3.2),face=p.reef?1:cl(.35-(wx*p.gx+wz*p.gz)*.8,.12,1),power=n2(p.x/45+id*3.7,p.z/45-id*2.3,3),E=Hb*face;
    // only the higher part of the waves throws water, and never the same places twice in a row
    const hit=p.reef?cl((power-.58)*3,0,1)*cl(E-.5,0,1.6):p.rock>.35?cl((power-.27)*2.6,0,1)*cl(E*2.1-.12,0,3)*cl(p.rock*1.5,0,1):cl((power-.6)*2.5,0,1)*cl(E-.45,0,1)*.45;if(hit<.06||left<=0)continue;
    const n=far<350?7+Math.round(Math.min(hit,2)*12):far<800?4:2,big=far<350?1:far<800?1.5:2.1,y=.12+Hb*.2;
    for(let k=0;k<n&&left>0;k++){left--;count++;const side=(rnd()-.5)*9,px=p.x-p.gz*side+p.gx*(rnd()*2.5-.5),pz=p.z+p.gx*side+p.gz*(rnd()*2.5-.5),q=rnd(),kd=p.reef?(q<.45?2:.3):(q<.5?.12+.3*rnd():q<.82?1:2);
     // height of the throw: about one to two wave heights at rocks, a low spill on sand and reef
     const top=(p.rock>.35&&!p.reef?.7+3.*rnd()*rnd():.25+.4*rnd())*(.35+hit*.95)*(kd===1?1.35:1),up=Math.sqrt(19.62*top),out=(rnd()-.35)*(.8+hit),al=(rnd()-.5)*1.6;
     bow.emit(px,y,pz,p.gx*out-p.gz*al+wx*.4,up,p.gz*out+p.gx*al+wz*.4,cl(up/4.9,.5,1.9)*(kd===2?1.7:1),(.9+1.2*rnd())*(.6+hit*.6)*big*(kd===2?1.5:1),Math.min(.95,(kd===2?.2:.55)+.3*rnd()+.1*hit),kd,y-.3,y-.3,bow.now()+rnd()*rnd()*.7)}}}}};
