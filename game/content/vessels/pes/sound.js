// What the sound of this ship needs beyond her data. rooms: closed spaces [aft, forward, lowest, highest, half width aft, half width at the front] in metres, ship axes.
// air: share of the sound outside that comes in through walls and windows, dull: Hz above which nothing much gets in, steel: how well blows on the hull are felt there. EST.
// wheelhouse: MODEL, the room built in tools/ship-model/bridge.js. below: everything under the main deck, not a modelled room.
VESSEL.sound={rooms:[{name:'wheelhouse',box:[10.2,18.9,10.65,13.25,4.4,2.4],air:.3,dull:480,steel:1},{name:'below',box:[-49,43,-3.4,5.1,6,2.6],air:.3,dull:300,steel:1.5}]};
