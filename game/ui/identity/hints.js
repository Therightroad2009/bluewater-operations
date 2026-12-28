// HOVER BOXES. One box for the whole game, filled with what is under the mouse. The texts are in hint-texts.js, the look is in theme.css.
// Nothing runs while the mouse rests on something without a text; while a box is open, its values are read four times a second and only what changed is written.
window.HINTS=function(texts){const box=document.createElement('div');box.className='hint';box.setAttribute('role','tooltip');box.innerHTML='<header><b></b><kbd></kbd></header><p></p><dl></dl><footer></footer>';document.body.appendChild(box);
 const[head,text,list,foot]=box.children,[title,key]=head.children,FIRST=420,NEXT=110,put=(e,t)=>{t=t||'';if(e.textContent!==t)e.textContent=t};
 let now=null,shown=false,wait=0,live=0,end=0,left=-1e9,quiet=null,mx=0,my=0;
 // now: {id, el, get, at: 'mouse' or undefined, delay, beside: the panel the box stands next to, if not its own}. id says whether it is still the same thing, even if the page has replaced the element
 const fill=()=>{const d=now.get();if(!d){hide();return false}put(title,d.title);put(key,d.key);put(text,d.text);put(foot,d.hint);
  const rows=(d.info||[]).filter(r=>r&&r[1]!==undefined&&r[1]!==null&&r[1]!=='');while(list.children.length>rows.length*2)list.lastChild.remove();while(list.children.length<rows.length*2)list.append(document.createElement('dt'),document.createElement('dd'));
  rows.forEach((r,i)=>{put(list.children[i*2],r[0]);const v=list.children[i*2+1];put(v,r[1]);v.classList.toggle('warn',!!r[2])});return true};
 // beside its panel and never on it, so no control is covered; on the chart and in the picture of the sea beside the mouse
 const place=()=>{const W=innerWidth,H=innerHeight,w=box.offsetWidth,h=box.offsetHeight,M=8,fit=(v,s,S)=>Math.max(M,Math.min(S-s-M,v));let x,y,up=false;
  if(now.at==='mouse'){x=mx+22;y=my+20;if(x+w>W-M)x=mx-w-14;if(y+h>H-M){y=my-h-12;up=true}}
  else{const e=now.el.getBoundingClientRect(),p=(now.beside||now.el.closest('.box,#map')||now.el).getBoundingClientRect(),row=now.row||e;
   if(p.width>W*.55||p.top>H*.6||p.width>p.height*6){x=e.left+e.width/2-w/2;up=p.top>H/2;y=up?p.top-h-M:p.bottom+M}
   else{x=p.right+M;if(x+w>W-M||now.side==='left')x=p.left-w-M;y=row.top+row.height/2-18;if(x<M){x=e.left;y=p.bottom+M;if(y+h>H-M)y=p.top-h-M}}}
  box.classList.toggle('up',up);box.style.transform=`translate(${Math.round(fit(x,w,W))}px,${Math.round(fit(y,h,H))}px)`};
 const show=()=>{if(!now||!fill())return;place();shown=true;box.classList.add('on');clearTimeout(end);if(now.stay)end=setTimeout(stop,now.stay);clearInterval(live);live=setInterval(()=>{if(now.el&&!now.el.isConnected)return hide();const w=box.offsetWidth,h=box.offsetHeight;if(fill()&&(w!==box.offsetWidth||h!==box.offsetHeight))place()},250)};
 const hide=()=>{clearTimeout(wait);clearTimeout(end);clearInterval(live);if(shown){left=performance.now();box.classList.remove('on')}shown=false;now=null};
 const want=n=>{if(!n){quiet=null;hide();return}if(now&&now.id===n.id){now.el=n.el;return}if(quiet===n.id&&n.at!=='mouse'){hide();return}quiet=null;const soon=shown||performance.now()-left<250;hide();now=n;wait=setTimeout(show,n.delay||(soon?NEXT:FIRST))};
 // after a click, a key or the wheel the box is gone and stays away until the mouse goes to something else
 const stop=()=>{if(now)quiet=now.id;hide()};
 const find=(t,x,y)=>{if(!t||!t.closest||t.matches('option'))return null;for(let e=t;e&&e!==document.documentElement;e=e.parentElement)for(const[sel,f]of texts)if(e.matches(sel)){const n=f(e,x,y);if(n)return{el:e,...n,id:n.id||sel}}return null};
 let frame=0,last=null;const look=()=>{frame=0;want(last&&!last.b?find(last.t,mx,my):null)};
 // many mouse reports in one picture are answered once
 addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const far=Math.hypot(e.clientX-mx,e.clientY-my);mx=e.clientX;my=e.clientY;last={t:e.target,b:e.buttons};if(now&&now.at==='mouse'&&far>0){if(shown?far>3:true)hide()}if(!frame)frame=requestAnimationFrame(look)},{capture:true,passive:true});
 for(const k of['pointerdown','keydown','wheel'])addEventListener(k,stop,{capture:true,passive:true});
 for(const k of['blur','resize'])addEventListener(k,hide);document.documentElement.addEventListener('pointerleave',()=>{last=null;hide()});document.addEventListener('scroll',stop,{capture:true,passive:true});
 return{box,hide,get on(){return shown}}};
