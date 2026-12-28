// The surfaces of the bridge interior. [name, colour (linear r, g, b), roughness, metal, pattern, strength of the pattern]
// Patterns (shader in game/ship/bridge/room.js): 0 smooth paint, 1 leather, 2 studded rubber, 3 brushed metal, 4 wood, 5 floor covering with speckles, 6 grained plastic, 7 printed (picture from the print sheet), 8 cloth
'use strict';
const L=[['none',[.4,.4,.4],.6,0,0,0],
 ['floor',[.15,.172,.19],.52,0,5,1],['mat',[.036,.039,.043],.72,0,2,1],['wall',[.56,.575,.565],.46,0,0,1],['ceil',[.66,.68,.685],.26,.25,3,.35],['dark',[.012,.013,.014],.7,0,0,0],
 ['dash',[.055,.06,.066],.62,0,6,1],['work',[.45,.47,.475],.42,0,6,.7],['front',[.082,.090,.10],.55,0,6,.8],['frame',[.24,.26,.27],.4,0,6,.5],['seat',[.050,.054,.062],.55,0,1,1],['seam',[.03,.033,.038],.6,0,8,1],
 ['steel',[.56,.57,.58],.26,.9,3,1],['chrome',[.68,.69,.70],.12,1,0,0],['black',[.018,.019,.021],.45,0,6,1],['rubber',[.02,.02,.021],.85,0,0,.6],['red',[.42,.025,.018],.3,0,0,.4],['white',[.68,.69,.67],.5,0,0,.3],
 ['wood',[.27,.155,.085],.36,0,4,1],['paper',[.74,.74,.70],.85,0,0,.2],['print',[1,1,1],.62,0,7,0],['key',[.075,.082,.09],.5,0,6,.6],['cap',[.36,.38,.39],.38,0,6,.4],['lamp',[.82,.84,.84],.35,0,0,0],['yellow',[.52,.34,.03],.4,0,0,.3],
 ['green',[.03,.26,.12],.3,0,0,.2],['cloth',[.05,.065,.09],.9,0,8,1],['brass',[.52,.38,.16],.25,.9,3,.6]];
module.exports={LIST:L,id:Object.fromEntries(L.map((t,i)=>[t[0],i]))};
