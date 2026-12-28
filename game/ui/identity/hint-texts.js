// WHAT THE HOVER BOXES SAY. For every part of the interface: title, one short sentence, values if there are any, and what a click does.
// Rows of the list: [which element, function(element, x, y) that gives {id, get, at, row, delay}]. get() is asked again while the box is open, so values stay true.
// The texts only repeat what the game itself does. A number that is an estimate or comes from a coarse map says so.
window.HINT_TEXTS=function(o){const{compass,E,NAV,UI,FREE,ENV,VESSEL,orders,seen}=o,$=i=>document.getElementById(i),d3=v=>String(Math.round(v)%360).padStart(3,'0')+'°',kn=v=>v.toFixed(1)+' kts',nm=v=>v.toFixed(v<10?2:1)+' nm';
 const two=v=>String(v).padStart(2,'0'),state=()=>ENV.stateOf(o.waves()),still=(title,text,more)=>()=>({get:()=>({title,text,...more})});
 const wind=()=>[['Wind','from '+d3(E.wind.now)+'T, '+E.wind.kn.toFixed(0)+' kts']],sea=()=>[['Sea state',state()+' '+ENV.SEA[state()][0].toLowerCase()],['Wave height',o.waves().toFixed(1)+' m']],air=()=>[['Cloud',Math.round(E.out.cover*8)+'/8'],['Visibility',(E.visNow||E.cur.vis).toFixed(0)+' km']];
 // read-outs on the left, by their label
 const DATA={
  HDG:['Heading','Direction the bow points to, from true north.'],
  'CRS ORD':['Ordered course','Course the helmsman holds. Manual: you steer with the rudder.',()=>({hint:'Set it under Course in the bar below'})],
  SPD:['Speed through the water','What the ship makes against the water around her.'],
  GROUND:['Speed and track over the ground','Includes wind, current and drift, so it can differ from heading and speed.'],
  'SPD LIM':['Highest speed in this sea','High waves slow the ship. The limit follows the sea state.',()=>({info:sea()})],
  ENGINE:['Engine order','Step of the engine telegraph and the speed it stands for.'],
  SHAFTS:['Propeller shafts','Turns per minute, and the pitch of the propeller blades.'],
  RUDDER:['Rudder','Angle now, and the ordered angle. P is port, S is starboard.'],
  KEEL:['Water under the keel','Depth below the lowest point of the ship. From a coarse depth map, not for real navigation.'],
  POS:['Position','Latitude and longitude of the ship.'],
  WIND:['True wind','Direction the wind comes from, and its speed.',()=>({info:[['Mean wind',E.wind.mean.toFixed(0)+' kts'],['Set by',E.windAuto?'the conditions':'hand']]})],
  SEA:['Sea state','State from 0 to 9, height of the larger waves and where they come from.',()=>({info:sea()})],
  WX:['Weather','Conditions now and the share of the sky under cloud, in eighths.',()=>({info:air()})]};
 const CHART={POS:DATA.POS,HDG:DATA.HDG,COG:['Course over the ground','Direction the ship really moves, with wind and current.'],ORD:DATA['CRS ORD'],STW:DATA.SPD,SOG:['Speed over the ground','Includes wind, current and drift.'],KEEL:DATA.KEEL,CUR:['Mouse on the chart','Position under the mouse, with bearing and distance from the ship.']};
 const row=(id,D)=>[D&&{id,get:()=>({title:D[0],text:D[1],...(D[2]?D[2]():{})})}][0];
 // the read-out is written anew ten times a second, so the line is found by its height and not by its element
 const dataRow=(e,x,y)=>{let b=null;for(const q of e.querySelectorAll('b')){if(q.getBoundingClientRect().top>y)break;b=q}const n=b&&row('data '+b.textContent,DATA[b.textContent]);return n&&{...n,row:b.getBoundingClientRect()}};
 const chartRow=(e,x,y)=>{const r=e.getBoundingClientRect(),h=parseFloat(getComputedStyle(e).lineHeight),i=Math.floor((y-r.top-11)/h),L=e.textContent.split('\n');let k=i;while(k>0&&L[k]&&L[k][0]===' ')k--;const w=(L[k]||'').split(' ')[0],n=row('chart '+w,CHART[w]);return n&&{...n,row:{top:r.top+11+i*h,height:h}}};
 const ORDER={'Back Full':'Both propellers full astern.','All Stop':'No thrust. The ship loses way by herself.','Ahead 1/3':'Slow ahead, for close waters.','Ahead 2/3':'Moderate speed ahead.','Ahead Standard':'Usual speed at sea.','Ahead Full':'High speed ahead.','Ahead Flank':'All the speed the ship has.'};
 const engine=e=>{const i=[...e.parentNode.children].indexOf(e),q=orders[i];return{id:'order '+i,get:()=>({title:q[0],text:ORDER[q[0]],info:[['Ordered speed',q[1]+' kts'],['Speed now',kn(o.speed())],q[1]>o.limit()+.5&&['Limit in this sea',o.limit().toFixed(0)+' kts',1]],hint:e.classList.contains('on')?'This order is given':'Click to order'})}};
 const rudder=e=>{const k=e.dataset.k,T={a:['Rudder to port','A','Turns the ship to the left. One click orders 5 degrees.','Hold to keep turning the rudder'],x:['Rudder midships','X','Puts the rudder straight.','Click to order'],d:['Rudder to starboard','D','Turns the ship to the right. One click orders 5 degrees.','Hold to keep turning the rudder']}[k];return{id:'rudder '+k,get:()=>({title:T[0],key:T[1],text:T[2],hint:T[3],info:NAV.cmd!==null&&[['Ordered course','given up by this']]||[]})}};
 const time=e=>{const t=e.textContent;return{id:'time '+t,get:()=>({title:'Time '+t,text:t.startsWith('1×')?'The simulation runs at its real speed.':'Everything runs '+parseInt(t)+' times as fast: ship, sea and weather.',hint:e.classList.contains('on')?'Running now':'Click to choose'})}};
 const level=e=>{const n=e.querySelector('input')||e,k=n.dataset.v,T={master:'All sounds of the game together.',engine:'Main engines and exhaust.',ocean:'Waves, wake and water along the hull.',wind:'Wind in the rigging and over the deck.',weather:'Rain on the sea, and thunder.',hull:'Pumps, fans and the ship working in the sea.',other:'Surf on the shore and on reefs.',ui:'Clicks and signals of the interface. The sea and the ship stay as they are.'};
  return{id:'level '+k,get:()=>({title:e.textContent.trim(),text:T[k],info:[['Level',Math.round(n.value*100)+' %']],hint:'Drag to change'})}};
 const list=(title,text,more)=>()=>({get:()=>({title,text,info:more?more():[]})});
 const PLACES={sa:'San Andrés',pr:'Providencia and Santa Catalina',bo:'Cayo Bolívar',al:'Cayos de Alburquerque',ro:'Cayo Roncador'},land=(k,q)=>({title:PLACES[k]||'Island',text:k==='sa'||k==='pr'?'Inhabited island of the archipelago, Colombia.':'Cays of the archipelago, Colombia.',info:[['From the ship',d3(q.brg)+'T'],['Distance',nm(q.nm)]]});
 const ship=()=>({title:'PES frigate',text:'Your ship. Plataforma Estratégica de Superficie, Colombian Navy.',info:[['Length',VESSEL.length.toFixed(0)+' m'],['Beam',VESSEL.beam.toFixed(1)+' m'],['Full load','about '+VESSEL.displacement.toLocaleString('en-US')+' t'],['Heading',d3(o.heading())+'T'],['Speed',kn(o.speed())]]});
 const chart=(e,x,y)=>{if(!NAV.open)return{id:'small chart',get:()=>({title:'Tactical chart',key:'Tab',text:'Depths, coasts and the ship’s surroundings.',hint:'Click to open'})};
  const r=e.getBoundingClientRect(),q=NAV.at(x-r.left,y-r.top);if(!q)return null;const tool=e.parentNode.dataset.tool,F={
   wpt:()=>({title:'Waypoint '+(q.i+1),text:'Place marked on the chart.',info:[['Bearing',d3(q.brg)+'T'],['Distance',nm(q.nm)]],hint:q.chosen?'Selected':'Click to select'}),
   ship:()=>({...ship(),hint:q.chosen?'Selected':'Click to select'}),land:()=>land(q.key,q),
   water:()=>({title:'Open water',text:'Depth from a coarse map, not surveyed.',info:[['Depth',q.depth===null?'no data':'≈'+Math.round(q.depth)+' m'],['From the ship',d3(q.brg)+'T'],['Distance',nm(q.nm)]],hint:tool==='wpt'?'Click to set a waypoint':tool==='meas'?'Click to measure from here':'Drag to move the chart'})};
  return{id:'chart '+q.kind+(q.i??q.key??''),at:'mouse',delay:q.kind==='water'?900:q.kind==='wpt'?160:420,get:F[q.kind]}};
 // the picture of the sea: only when the mouse rests, for seven seconds, and only the ship and the islands have a text
 const dial=()=>({title:'Compass',text:'The number is where the camera looks. The small hull shows where the bow points.',info:[['View',d3(compass.view||0)+'T'],['Heading',d3(o.heading())+'T'],NAV.cmd!==null&&['Ordered course',d3(NAV.cmd)+'T']]});
 const picture=(e,x,y)=>{if(NAV.open)return{id:'small picture',side:'left',get:()=>({title:'Back to the sea',key:'Tab',text:'Shows the ship in the large picture again.',hint:'Click to return, drag to turn the camera'})};const k=compass.el.getBoundingClientRect();return!NAV.open&&x>k.left&&x<k.right&&y>k.top&&y<k.bottom?{id:'compass',at:'mouse',stay:7000,get:dial}:({id:'picture',at:'mouse',delay:850,stay:7000,get:()=>{const r=e.getBoundingClientRect(),q=seen((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);return q&&(q.kind==='ship'?ship():land(q.key,q))}})};
 const none=e=>e.getAttribute('aria-disabled')==='true';
 return[
  ['#clock',()=>({get:()=>{const z=new Date(UI.ms),t=two(z.getUTCHours())+two(z.getUTCMinutes())+'Z';return{title:UI.zulu?'Zulu time':'Local time',text:UI.zulu?'World time, the same for every ship.':'Time in San Andrés.',info:[UI.zulu?['Local',UI.hhmm()+'L']:['Zulu',t]],hint:UI.zulu?'Click for local time':'Click for Zulu time'}}})],
  ['#data',dataRow],['#mi',chartRow],
  ['#tele button',engine],['[data-k]',rudder],['[data-tc]',time],
  ['#oc',()=>({get:()=>({title:'Ordered course',text:'The helmsman steers to this course and holds it.',info:[['Now',NAV.cmd===null?'manual':d3(NAV.cmd)+'T']],hint:'0 to 359, then Enter. Empty: manual'})})],
  ['#swap',()=>({get:()=>({title:NAV.open?'Back to the sea':'Tactical chart',key:'Tab',text:NAV.open?'Shows the ship in the large picture again.':'Opens the chart in the large picture. The sea moves to the corner.'})})],
  ['#follow',e=>({get:()=>/Stern/.test(e.textContent)?{title:'Camera follows the stern',text:'The camera turns with the ship.',hint:'Click to let it turn freely'}:{title:'Camera turns freely',text:'The camera keeps its direction while the ship turns.',hint:'Click to follow the stern'}})],
  ['#reset',still('Reset camera','Puts the ship camera back to its first place and distance.')],
  ['#freeb',()=>({get:()=>({title:'Free camera',key:'2',text:FREE.on?'You fly the camera yourself.':'Leaves the ship and flies anywhere, also under water.',hint:FREE.on?'Click to go back to the ship':'Click to start'})})],
  ['#fc [data-go=ship]',still('To the ship','Moves the free camera beside your ship.')],['#fc [data-go=sa]',still('To San Andrés','Moves the free camera to the island. The ship stays where she is.')],['#fc [data-go=pr]',still('To Providencia','Moves the free camera to the island. The ship stays where she is.')],
  ['#fcinfo',still('Free camera','Speed of the camera, its height and its place.',{hint:'Wheel or + and − change the speed'})],
  ['[data-m=pan]',still('Move the chart','Drag to move it, turn the wheel to zoom.')],['[data-m=wpt]',still('Waypoints','Click on the chart to mark a place, or to select a mark.')],['[data-m=meas]',still('Measure','Click two places for bearing and distance.')],
  ['#zi',still('Closer','Shows less water in more detail.',{hint:'The wheel does the same'})],['#zo',still('Wider','Shows more water.',{hint:'The wheel does the same'})],['#ctr',still('Own ship','Brings the ship back to the middle and follows her.')],
  ['#steer',e=>({get:()=>({title:'Steer to waypoint',text:'Orders the course from here to the selected waypoint.',hint:none(e)?'Select a waypoint first':'Click to order'})})],
  ['#del',e=>({get:()=>({title:'Delete waypoint',text:'Removes the selected waypoint.',hint:none(e)?'Select a waypoint first':'Click to delete'})})],
  ['#mt label',e=>e.querySelector('#set')?{get:()=>({title:'Current',text:'Direction the water flows to, and its speed. It carries the ship along.',info:[['Now',d3(NAV.set)+', '+kn(NAV.drift)]]})}:null],
  ['#map canvas',chart],
  // developer menu
  ['#dev label:has(#date)',still('Date','Moves the Sun, the Moon and the stars, and the season.')],['#dev label:has(#time)',()=>({get:()=>({title:'Local time',text:'Sets the time of day.',info:[['Now',UI.hhmm()]],hint:'Drag to change'})})],
  ['#dev label:has(#area)',list('Sea area','Weather, light and mist of this area. The map stays the same.')],
  ['#dev label:has(#wx)',list('Conditions','The weather. Dynamic changes it by itself, by the climate of the month.',()=>[...air(),...wind()])],
  ['#dev label:has(#wt)',list('Change takes','How long the weather needs to change to a new choice.')],
  ['#dev label:has(#cc)',()=>({get:()=>({title:'Cloud cover',text:'Share of the sky under cloud.',info:[['Now',$('cco').textContent]],hint:'Drag to set it by hand'})})],
  ['#dev label:has(#ca)',still('Cloud cover from the weather','On: the conditions decide. Off: the slider decides.')],
  ['#dev label:has(#cf)',list('Cloud formation','Kind of cloud. The cover stays as it is.')],
  ['#dev label:has(#sea)',list('Sea state','Height of the waves, from 0 to 9, or by the wind.',sea)],
  ['#rose',()=>({get:()=>({title:'Wind direction',text:'The line points to where the wind comes from.',info:wind(),hint:'Click or drag on the ring'})})],
  ['#dev label:has(#wa)',still('Wind from the weather','On: the conditions decide. Off: your values stay.')],
  ['#dev label:has(#wf)',()=>({get:()=>({title:'Wind by hand',text:'Direction it comes from, and speed.',info:wind()})})],
  ['#dev label:has(#wd)',()=>({get:()=>({title:'Swell',text:'Direction the long waves come from.',info:[['Now',d3(E.sea.swellFrom)+'T'],['Height',E.sea.swellHs===undefined?'':E.sea.swellHs.toFixed(1)+' m']]})})],
  ['#dev label:has(#quality)',list('Resolution','Points drawn for each point of the screen. High is the sharpest and costs the most.')],
  ['#dev label:has(#wc)',list('Water clarity','How far you can see under water.')],
  ['#bench',e=>({get:()=>({title:'Benchmark',text:'Measures the picture rate in ten situations. Takes about three minutes.',hint:none(e)?'Running now':'Click to start'})})],
  ['#mixer label',level],['#music label',e=>{const n=e.querySelector('input'),v=n.dataset.music;return{id:'music '+v,get:()=>v==='on'?{title:'Music',text:'Twelve pieces written for this game. The sea and the ship stay as loud as they are.',hint:n.checked?'Click to turn the music off':'Click to turn the music on'}:{title:'Music level',text:'Only the music. It does not follow All sound; the key M silences both.',info:[['Level',Math.round(n.value*100)+' %']],hint:'Drag to change'}}}],['#music button',still('Next piece','The piece that plays now fades out and another one begins.')],['#music summary',still('Music','Switch, level and the piece that plays now.',{hint:'Click to open or close'})],['#mixer button',still('Default levels','Sets every sound level back to 100 %.')],['#mixer summary',()=>({get:()=>({title:'Sound levels',key:'M',text:'A slider for each group of sounds. The key M mutes everything.',info:[['Sound now',o.audio.mode==='on'?'on':o.audio.mode==='off'?'muted':'starts with a click']],hint:'Click to open or close'})})],
  ['body>canvas',picture]]};
