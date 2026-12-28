// Frame pacing and the benchmark. The picture is always drawn at the full size chosen under Resolution.
window.PERF=function(o){const{R,U,E,sea,ship,terrain,look,free,view}=o,$=i=>document.getElementById(i),off={};
 // graphics-card time, where the browser allows it
 const gl=R.getContext&&R.getContext(),qx=gl&&gl.getExtension&&gl.getExtension('EXT_disjoint_timer_query_webgl2'),qs=[];let qa=null;
 const name=(()=>{try{const e=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch(_){return'unknown'}})();
 const poll=()=>{while(qs.length&&gl.getQueryParameter(qs[0].q,gl.QUERY_RESULT_AVAILABLE)){const{q,s}=qs.shift(),bad=gl.getParameter(qx.GPU_DISJOINT_EXT),v=bad?NaN:gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);if(!(v>0&&v<500))continue;if(s&&s===seg)s.gpu.push(v)}};
 const used=()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):0;
 let part={},tk_=0,mark_=0,first=0,last=0,start=0,calls=0,tris=0,run=null,seg=null,raf=0,hz=16.7,iv=[];
 const quality=()=>{const q=+$('quality').value;R.setPixelRatio(Math.min(devicePixelRatio,q));look.samples(q<=1&&$('quality').selectedIndex===2?2:4);dispatchEvent(new Event('resize'))};$('quality').onchange=quality;

 const target=()=>Math.max(1000/75,hz*.99);
 // learns how fast the screen is; no limit on the frame rate
 const seen=now=>{const d=now-raf;raf=now;if(d>2&&d<60){iv.push(d);if(iv.length>90){const s=iv.sort((a,b)=>a-b);hz=s[Math.floor(s.length*.2)];iv=[]}}};

 // BENCHMARK. Part 1: situations, as played. Part 2: the true cost of a frame. A graphics card with little to do lowers its own clock, so its time in
 // part 1 creeps up towards the time available. Part 2 draws every frame LOAD times over to keep the card busy, and divides. Part 3: cost of each feature, same way.
 const LOAD=4;
 const cam_=()=>{free.enter()},scenes=[['Normal sailing',()=>{}],['Rough sea, state 6',()=>{E.auto=false;E.setSea(6)}],['Storm, sea state 7',()=>{E.auto=false;E.go('storm',0);E.setSea(7)}],['Overcast and rain',()=>{E.auto=false;E.go('rain',0);E.setSea(5)}],
  ['Sunrise',()=>{UI.ms=UI.fromLocal('2026-12-23',6.3)}],['Time x10',()=>{$('tc').value=10}],['Along the coast',()=>{cam_();view(12.585,-81.692,8,-1.2,-.05)}],
  ['Above the reef',()=>{cam_();view(12.56,-81.64,160,-1.3,-.25)}],['High over San Andres',()=>{cam_();view(12.52,-81.64,900,-.6,-.45)}],['Under water',()=>{cam_();view(12.553,-81.668,-4,-1.3,-.15)}]];
 // Part 4: every drawing step timed by itself on the card, in four situations. Work done once a picture is not divided by LOAD.
 const deep=[['Normal sailing',0],['Overcast and rain',3],['Along the coast',6],['Under water',9]],pool=[];let steps=null,cur=null,once=true,busy=false;
 const lab=n=>{if(!steps||!busy)return;if(cur&&cur.n===n&&cur.o===once)return;if(cur){gl.endQuery(qx.TIME_ELAPSED_EXT);pool.push(cur);cur=null}
  if(n!==null){const q=gl.createQuery();gl.beginQuery(qx.TIME_ELAPSED_EXT,q);cur={q,n,o:once,to:steps}}};
 const collect=()=>{while(pool.length&&gl.getQueryParameter(pool[0].q,gl.QUERY_RESULT_AVAILABLE)){const p=pool.shift(),v=gl.getQueryParameter(p.q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(p.q);if(v>=0&&v<500&&p.to===steps)steps.t[p.n]=(steps.t[p.n]||0)+v/(p.o?1:LOAD)}};
 const what=(c,s,ob)=>{if(!s||!s.isScene)return'Ship shadow';if(s!==ship.parent)return s.name||(s.userData.sim?'Hull water and foam':'Pass '+(t=>t?t.width+' x '+t.height:'screen')(R.getRenderTarget()));
  if(!R.getRenderTarget()||R.getRenderTarget().width===1024&&R.getRenderTarget().height===1024)return'Ship mirror picture';if(ob===sea)return'Sea';for(let q=ob;q;q=q.parent)if(q===ship)return'Ship';if(terrain()&&ob.parent===terrain().group)return'Seabed, coarse';return ob.name||ob.type+' '+(ob.material.type||'')+' '+ob.geometry.id};
 // taps on the drawing functions, only while part 4 runs
 const tap=on=>{if(!on){if(tap.f){lab(null);R.renderBufferDirect=tap.f;gl.blitFramebuffer=tap.b;tap.f=null}return}tap.f=R.renderBufferDirect;tap.b=gl.blitFramebuffer;
  R.renderBufferDirect=(...a)=>{lab(what(a[0],a[1],a[4]));tap.f(...a)};gl.blitFramebuffer=(...a)=>{lab('Edge smoothing, joining');tap.b.apply(gl,a);lab('Other')}};
 const vis=(f)=>[()=>f(false),()=>f(true)],flag=k=>[()=>off[k]=1,()=>off[k]=0],
  parts=[['Clouds',...flag('cloud')],['Fog',...flag('fog')],['Sea',...vis(v=>sea.visible=v)],['Island and seabed',...vis(v=>{if(terrain())terrain().group.visible=v})],['Ship',...vis(v=>ship.visible=v)],['Ship reflection',...flag('reflect')],['Shadows',...flag('shadow')],['Wake',...flag('wake')],['Spray',...flag('spray')],['Map',()=>NAV.hidden=true,()=>NAV.hidden=false]];
 const mean=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),med=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:0;
 // The browser stops the page while its window is hidden or covered. Such a pause says nothing about the game: it is written down and the situation is measured again.
 let away=false;const gone=()=>{away=true};document.addEventListener('visibilitychange',()=>{if(document.hidden)gone()});addEventListener('blur',gone);
 const open=(settle,len)=>seg={t0:performance.now(),settle,len,f:[],cpu:[],gpu:[],long:[]};
 const say=()=>$('report').textContent=run.rows.join('\n');
 const stat=s=>{const f=[...s.f].sort((a,b)=>a-b),lim=target()*1.4;return{fps:1000/mean(f),ms:mean(f),low:1000/mean(f.slice(-Math.max(1,Math.round(f.length*.01)))),min:1000/(f[f.length-1]||1),p95:f[Math.floor(f.length*.95)]||0,late:100*f.filter(v=>v>lim).length/(f.length||1),cpu:mean(s.cpu),top:Math.max(0,...s.cpu),long:s.long,gpu:s.gpu.length?med(s.gpu):0}};
 const restore=()=>{E.load(run.env);UI.ms=run.ms;$('tc').value=run.tc;if(!run.free)free.exit();else free.goto(...run.free)};
 const N1=scenes.length,N2=N1*2;
 const step=()=>{const r=run;if(r.i<N1){if(r.i)restore();scenes[r.i][1]();open(2500,5000);return}
  if(r.i===N1){r.rows.push('','One frame at full graphics speed'+(qx?':':' (no graphics timer in this browser):'))}
  if(r.i<N2){restore();scenes[r.i-N1][1]();open(1200,1800);return}
  if(r.i===N2){restore();E.auto=false;r.rows.push('','What each feature costs, normal sailing:')}
  const k=r.i-N2;if(k<parts.length*2){if(k%2)parts[k>>1][1]();open(700,1300);return}
  const z=k-parts.length*2;if(z<deep.length&&qx){if(z===0)r.rows.push('','Each drawing step, graphics time in ms:');restore();scenes[deep[z][1]][1]();open(1500,2500);steps={t:{},n:0};if(!tap.f)tap(true);return}
  tap(false);steps=null;restore();$('bench').removeAttribute('aria-disabled');if(r.pause.length)r.rows.push('','The page stood still:',...r.pause);if(r.long.length)r.rows.push('','Longest calculations and what they were doing:',...r.long);const m=R.info.memory,p=R.info.programs;r.rows.push('',`Memory: ${m.textures} pictures, ${m.geometries} shapes, ${p?p.length:0} shaders${used()?', script '+used()+' MB':''}`,`Start: first picture after ${(first/1000).toFixed(1)} s`,'','Done. Target: 70-75 fps with few late frames in the first table, and under 13.3 ms in the second.');say();run=seg=null};
 const close=()=>{const s=stat(seg),r=run;if(r.i<N1)r.rows.push(`${scenes[r.i][0].padEnd(21)}${s.fps.toFixed(0).padStart(4)} fps  1% low ${s.low.toFixed(0).padStart(3)}  min ${s.min.toFixed(0).padStart(3)}  late ${s.late.toFixed(1).padStart(4)}%  frame ${s.ms.toFixed(1)}  cpu ${s.cpu.toFixed(1)} (most ${s.top.toFixed(0)})  gpu ${s.gpu?s.gpu.toFixed(1):'n/a'} ms  ${calls} calls  ${(tris/1000).toFixed(0)}k tri`);
  else if(r.i<N2)r.rows.push(`${scenes[r.i-N1][0].padEnd(21)} gpu ${s.gpu?(s.gpu/LOAD).toFixed(1):'n/a'} ms`);
  else if(r.i-N2>=parts.length*2){const z=r.i-N2-parts.length*2,l=Object.entries(steps.t).map(([n,v])=>[n,v/Math.max(1,steps.n)]).sort((a,b)=>b[1]-a[1]);r.rows.push(deep[z][0]+', all steps '+l.reduce((s,e)=>s+e[1],0).toFixed(1)+' ms');for(const[n,v]of l.slice(0,14))r.rows.push('  '+n.padEnd(30)+v.toFixed(2))}
  else{const k=r.i-N2;if(k%2===0)r.ref=s;else{parts[k>>1][2]();const v=(a,b)=>(a-b>=0?'+':'')+(a-b).toFixed(1);r.rows.push(`${parts[k>>1][0].padEnd(21)} gpu ${s.gpu?v(r.ref.gpu/LOAD,s.gpu/LOAD):'n/a'} ms`)}}
  if(r.i<N1)for(const q of s.long)r.long.push(`${scenes[r.i][0].padEnd(21)} ${q.d.toFixed(0).padStart(3)} ms at picture ${String(q.n).padStart(3)}: `+Object.entries(q.p).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+' '+v.toFixed(1)).join(', '));
  say();r.i++;step()};
 $('bench').onclick=()=>{if(run)return;UI.pause(false);$('bench').setAttribute('aria-disabled','true');const S=R.getDrawingBufferSize(new THREE.Vector2());away=false;run={i:0,again:-1,pause:[],long:[],env:E.save(),ms:UI.ms,tc:$('tc').value,free:free.on?[...free.pos,free.yaw,free.pitch]:null,rows:[name,`${S.x} x ${S.y} pixels, screen ${(1000/hz).toFixed(0)} Hz`,'']};say();$('report').textContent+='\nRunning (about 170 s; the second half is meant to stutter). Do not touch the controls.';step()};
 return{off,get running(){return!!run},loop(){once=false;return run&&run.i>=N1&&seg?LOAD:1}, // how often the picture is drawn
  begin(now){seen(now);start=mark_=performance.now();part={};if(!first)first=start;const d=now-last;last=now;
   if(seg&&d>1000&&start-d>=seg.t0){const k=run.again===run.i?2:1;run.pause.push(`${(run.i<N1?scenes[run.i][0]:'Later part').padEnd(21)} ${(d/1000).toFixed(1)} s, window ${away?'left, hidden or covered':'in front the whole time'}, last picture took ${tk_.toFixed(0)} ms of calculation${k<2?', measured again':''}`);away=false;if(k<2){run.again=run.i;open(seg.settle,seg.len)}}
   if(seg&&start-seg.t0>seg.settle){seg.f.push(d)}
   once=true;if(steps){collect();busy=pool.length<600&&!!seg&&start-seg.t0>seg.settle;if(busy){steps.n++;lab('Other')}}
   else if(qx&&qs.length<4&&seg){qa=gl.createQuery();gl.beginQuery(qx.TIME_ELAPSED_EXT,qa)}},
  // time used by each part of the main loop, only while the benchmark runs; kept for the longest pictures
  sec(k){if(!seg)return;const t=performance.now();if(!Object.hasOwn(part,k))part[k]=0;part[k]+=t-mark_;mark_=t},
  info(){calls=R.info.render.calls;tris=R.info.render.triangles},
  end(){if(steps&&busy){lab(null);busy=false}if(qa){gl.endQuery(qx.TIME_ELAPSED_EXT);qs.push({q:qa,s:seg&&start-seg.t0>seg.settle?seg:null});qa=null}if(qx)poll();const t=performance.now();tk_=t-start;
   if(!seg)return;if(t-seg.t0>seg.settle){const d=t-start;seg.cpu.push(d);seg.n=(seg.n||0)+1;if(d>8){seg.long.push({d,n:seg.n,p:part});seg.long.sort((a,b)=>b.d-a.d);seg.long.length=Math.min(seg.long.length,3)}};if(t-seg.t0>=seg.settle+seg.len)close()}}};
