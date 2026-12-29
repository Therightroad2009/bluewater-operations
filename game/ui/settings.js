// SETTINGS. What the player has chosen, kept on this computer, and how each choice reaches the game. The menu that shows them is ui/pause.js, the keys are in ui/keys.js.
// Ultra is the game as it is built: with it nothing here changes the picture at all.
window.SETTINGS=function(o){const{R,look,cache,fog,water,trees,dl,mirror,perf,audio,music,CAM,WALK,relayout}=o,PROGRAM=window.PROGRAM||null,
 // each graphics setting: [name, what it does, the choices, the value for Low, Medium, High, Ultra]
 GRAPHICS={
  smooth:['Anti-aliasing','Smooth edges on the ship, masts and waves.',[[0,'Off'],[2,'2×'],[4,'4×'],[8,'8×']],[0,2,4,4]],
  shadow:['Shadows','Sharpness of the shadows on the ship and the sea.',[[512,'Low'],[1024,'Medium'],[1536,'High'],[2048,'Ultra']],[512,1024,1536,2048]],
  mirror:['Reflections','Sharpness of the ship\'s mirror image in the water.',[[256,'Low'],[512,'Medium'],[768,'High'],[1024,'Ultra']],[256,512,768,1024]],
  cloud:['Clouds','Fineness of the clouds.',[[.34,'Low'],[.45,'Medium'],[.56,'High'],[2/3,'Ultra']],[.34,.45,.56,2/3]],
  fog:['Fog and light shafts','Fineness of fog, light shafts and beams under water.',[[5,'Low'],[4,'Medium'],[3,'High'],[2,'Ultra']],[5,4,3,2]],
  tree:['Vegetation','How many trees stand on the islands.',[[.4,'Low'],[.65,'Medium'],[.85,'High'],[1,'Ultra']],[.4,.65,.85,1]],
  glow:['Glow','Soft light around the Sun and bright things.',[[0,'Off'],[1,'On']],[1,1,1,1]],
  smear:['Motion blur','On the bridge, when you turn your head fast.',[[0,'Off'],[1,'On']],[0,1,1,1]],
  drops:['Drops on the camera','Rain and spray on the lens.',[[0,'Off'],[1,'On']],[1,1,1,1]]},LEVELS=['Low','Medium','High','Ultra'],
 START={size:0,limit:0,fov:55,room:60,mouse:.75,device:'',layout:'stereo',night:0,focus:0};
 for(const k in GRAPHICS)START[k]=GRAPHICS[k][3][3];
 const v={...START},heard=[];try{const s=JSON.parse(localStorage.getItem('cw-settings')||'{}');for(const k in START)if(typeof s[k]===typeof START[k])v[k]=s[k]}catch(_){}
 const near=(a,b)=>Math.abs(a-b)<1e-3,save=()=>{const s={};for(const k in v)if(v[k]!==START[k])s[k]=v[k];try{localStorage.setItem('cw-settings',JSON.stringify(s))}catch(_){}};

 // SIZE OF THE PICTURE. size: number of lines, 0 = as many as the screen has. The interface always stays sharp, only the 3D picture is drawn smaller and enlarged.
 const full=()=>Math.min(devicePixelRatio||1,1.5),ratio=()=>v.size?Math.min(full(),v.size/Math.max(1,innerHeight)):full();
 const fit=()=>{const r=ratio();if(Math.abs(R.getPixelRatio()-r)>1e-4){R.setPixelRatio(r);return true}return false};
 const sizes=()=>{const f=full(),h=Math.round(innerHeight*f),w=Math.round(innerWidth*f);return[[0,`${w} × ${h} (full)`],...[2160,1440,1200,1080,900,720,540].filter(n=>n<h-8).map(n=>[n,`${Math.round(w*n/h)} × ${n}`])]};

 // FRAME LIMIT. Pictures that come too early are left out; the time between them is counted, so the average is exact
 let due=0,idle=0;const pace=now=>{const n=idle||(perf().running?0:v.limit);if(!n)return true;const T=1000/n;if(now<due-1)return false;due=now-due>T?now+T:due+T;return true};

 const DO={size:()=>{if(fit())relayout()},limit(){},fov:()=>{CAM.lens.usual=v.fov},room:()=>{WALK.fov=v.room},mouse:()=>{CAM.speed=v.mouse},
  smooth:()=>look.samples(v.smooth),shadow:()=>{const s=dl.shadow;if(s.mapSize.x===v.shadow)return;s.mapSize.set(v.shadow,v.shadow*2);if(s.map){s.map.dispose();s.map=null}},
  mirror:()=>{if(mirror.width!==v.mirror)mirror.setSize(v.mirror,v.mirror)},cloud:()=>{cache.size=v.cloud},fog:()=>{fog.part=water.part=v.fog},tree:()=>{trees.dens=v.tree},
  glow:()=>{look.glow=!!v.glow},smear:()=>{look.smear=!!v.smear},drops:()=>{look.drops=!!v.drops},
  device:()=>{audio.route({device:v.device});music.device(v.device)},layout:()=>audio.route({layout:v.layout}),night:()=>audio.route({night:!!v.night}),focus:()=>audio.route({focus:!!v.focus})};
 const S={v,START,GRAPHICS,LEVELS,PROGRAM,pace,sizes,fit,
  set(k,x){if(v[k]===x)return;v[k]=x;DO[k]();save();heard.forEach(f=>f(k))},
  // which of the four levels the graphics settings stand for now; -1: a mixture
  get level(){return[3,2,1,0].find(i=>Object.keys(GRAPHICS).every(k=>near(v[k],GRAPHICS[k][3][i])))??-1},
  set level(i){for(const k in GRAPHICS)S.set(k,GRAPHICS[k][3][i])},
  plain(keys){for(const k of keys)S.set(k,START[k])},changed:f=>heard.push(f),
  // pictures a second behind an open menu, where nothing moves; 0: as usual
  set idle(n){idle=n}};
 for(const k in DO)if(v[k]!==START[k])DO[k]();
 return S};
