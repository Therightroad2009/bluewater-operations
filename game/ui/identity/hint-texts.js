// WHAT THE HOVER BOXES SAY. For every part of the interface: title, one short sentence, values if there are any, and what a click does.
// Rows of the list: [which element, function(element, x, y) that gives {id, get, at, row, delay}]. get() is asked again while the box is open, so values stay true.
// The texts only repeat what the game itself does. A number that is an estimate or comes from a coarse map says so.
window.HINT_TEXTS=function(o){const{compass,E,NAV,UI,ENV,orders,seen}=o,$=i=>document.getElementById(i),d3=v=>String(Math.round(v)%360).padStart(3,'0')+'°',kn=v=>v.toFixed(1)+' kts',nm=v=>v.toFixed(v<10?2:1)+' nmi';
 const state=()=>ENV.stateOf(o.waves()),still=(title,text,more)=>()=>({get:()=>({title,text,...more})});
 const wind=()=>[['Wind','from '+d3(E.wind.now)+'T, '+E.wind.kn.toFixed(0)+' kts']],sea=()=>[['Sea state',state()+' '+ENV.SEA[state()][0].toLowerCase()],['Wave height',o.waves().toFixed(1)+' m']],air=()=>[['Cloud',Math.round(E.out.cover*8)+'/8'],['Visibility',(E.visNow||E.cur.vis).toFixed(0)+' km']];
 const ORDER={'Back Full':'Both propellers full astern.','All Stop':'No thrust. The ship loses way by herself.','Ahead 1/3':'Slow ahead, for close waters.','Ahead 2/3':'Moderate speed ahead.','Ahead Standard':'Usual speed at sea.','Ahead Full':'High speed ahead.','Ahead Flank':'All the speed the ship has.'};
 const engine=e=>{const i=[...e.parentNode.children].indexOf(e),q=orders[i];return{id:'order '+i,get:()=>({title:q[0],text:ORDER[q[0]],info:[['Ordered speed',q[1]+' kts'],['Speed now',kn(o.speed())],q[1]>o.limit()+.5&&['Limit in this sea',o.limit().toFixed(0)+' kts',1]],hint:e.classList.contains('on')?'This order is given':'Click to order'})}};
 const rudder=e=>{const k=e.dataset.k,T={a:['Rudder to port',KEYS.label('port'),'Turns the ship to the left. One click orders 5 degrees.','Hold to keep turning the rudder'],x:['Rudder midships',KEYS.label('mid'),'Puts the rudder straight.','Click to order'],d:['Rudder to starboard',KEYS.label('stbd'),'Turns the ship to the right. One click orders 5 degrees.','Hold to keep turning the rudder']}[k];return{id:'rudder '+k,get:()=>({title:T[0],key:T[1],text:T[2],hint:T[3],info:NAV.cmd!==null&&[['Ordered course','given up by this']]||[]})}};
 const list=(title,text,more)=>()=>({get:()=>({title,text,info:more?more():[]})});
 const PLACES={sa:'San Andrés',pr:'Providencia and Santa Catalina',bo:'Cayo Bolívar',al:'Cayos de Alburquerque',ro:'Cayo Roncador'},land=(k,q)=>({title:PLACES[k]||'Island',text:k==='sa'||k==='pr'?'Inhabited island of the archipelago, Colombia.':'Cays of the archipelago, Colombia.',info:[['From the ship',d3(q.brg)+'T'],['Distance',nm(q.nm)]]});
 // the picture of the sea: only when the mouse rests, for seven seconds, and only the islands have a text
 const picture=(e,x,y)=>{if(NAV.open)return{id:'small picture',side:'left',get:()=>({title:'The sea',key:KEYS.label('map'),text:KEYS.label('map')+' shows it in the large picture again.',hint:'Drag to turn the camera'})};const k=compass.el.getBoundingClientRect();return x>k.left&&x<k.right&&y>k.top&&y<k.bottom?null:({id:'picture',at:'mouse',delay:850,stay:7000,get:()=>{const r=e.getBoundingClientRect(),q=seen((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);return q&&q.kind==='land'?land(q.key,q):null}})};
 const none=e=>e.getAttribute('aria-disabled')==='true';
 return[
  // Alcon's wish (2026-12-28): the clock says only what a click does; compass, time compression, chart and the read-outs at the top left have no box
  ['#clock',()=>({beside:$('pace'),get:()=>({title:UI.zulu?'Click for local time':'Click for Zulu time'})})],
  ['#tele button',engine],['[data-k]',rudder],
  ['#oc',()=>({get:()=>({title:'Ordered course',text:'The helmsman steers to this course and holds it.',info:[['Now',NAV.cmd===null?'manual':d3(NAV.cmd)+'T']],hint:'0 to 359, then Enter. Empty: manual'})})],
  // developer menu
  ['#dev label:has(#date)',still('Date','Moves the Sun, the Moon and the stars, and the season.')],['#dev label:has(#time)',()=>({get:()=>({title:'Local time',text:'Sets the time of day.',info:[['Now',UI.hhmm()]],hint:'Drag to change'})})],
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
  ['#bench',e=>({get:()=>({title:'Benchmark',text:'Measures the picture rate in ten situations. Takes about three minutes.',hint:none(e)?'Running now':'Click to start'})})],
  ['body>canvas',picture]]};
