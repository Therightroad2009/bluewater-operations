// HOW A SHIP SOUNDS IN THE WATER, worked out from her own data (length, beam, draught, displacement, waterline of the hull). Nothing here changes those data.
// A new ship needs no new code: SHIPSOUND(VESSEL) is enough. What cannot be calculated (rooms, taste) stands in VESSEL.sound, see content/vessels/pes/sound.js.
//   size    length scale of the ship against a frigate of 2,800 t: cube root of the displacement
//   pitch   playing speed of moving water: the eddies and air bubbles of a large ship are larger, so she sounds deeper, a boat higher and sharper
//   weight  strength of the deep parts, spark: of the bright parts        reach  m, up to where a part of the hull is heard at full strength
//   touchy  m/s, the weakest blow of a wave that makes a sound of its own: small for a light ship
//   blunt   how full the bow is: 1 for the slender bow of a frigate, more for a tanker, which shoves the water instead of cutting it
// EST: the exponents are chosen by judgement so that size changes the character and not only the loudness; they are no measured laws.
window.SHIPSOUND=V=>{const cl=(v,l,h)=>Math.max(l,Math.min(h,v)),L=V.length,S=V.stations,size=Math.cbrt(V.displacement/2800),own=V.sound||{};
 const half=x=>{let i=0;while(i<S.length-2&&S[i+1][0]<x)i++;const a=S[i],b=S[i+1],t=cl((x-a[0])/(b[0]-a[0]),0,1);return a[2]+(b[2]-a[2])*t};
 const entry=Math.max(.03,(half(.3*L)-half(.4*L))/(.1*L)),blunt=cl(entry/.2,.6,2.6); // half angle of the waterline at the bow, as a slope
 return Object.assign({L,half,size,entry,blunt,draft:V.draft,deck:(V.physics&&V.physics.freeboard)||.05*L,wide:V.beam/2,
  pitch:cl(Math.pow(size,-.3)*Math.pow(blunt,-.12),.6,1.9),blow:cl(Math.pow(size,-.36),.55,2),weight:cl(Math.pow(size,.42)*Math.pow(blunt,.25),.3,1.8),spark:cl(Math.pow(size,-.22),.65,1.5)*cl(Math.pow(blunt,-.3),.7,1.2),
  reach:20*cl(Math.sqrt(L/107),.35,1.8),touchy:cl(.5*Math.pow(size,.3),.2,.9),trail:cl(L*.9,12,260),
  // where the parts of the hull are, as a share of the length forward of midships [aft end, forward end]
  zone:{bow:[.40,.5],fore:[.15,.40],mid:[-.22,.15],aft:[-.42,-.22],stern:[-.6,-.42]},rooms:[]},own)};
