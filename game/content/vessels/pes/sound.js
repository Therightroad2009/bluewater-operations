// What the sound of this ship needs beyond her data. rooms: closed spaces [aft, forward, lowest, highest, half width aft, half width at the front] in metres, ship axes.
// air: share of the deep sound outside that comes in through walls and windows, dull: Hz above which less and less gets in, steel: how well blows on the hull are felt there. EST:
// thick laminated glass and insulated steel keep out about 10 dB of a deep rumble, 25 dB at 500 Hz and 40 dB of a hiss.
// wheelhouse: MODEL, the room built in tools/bridge-room/room.js. It is the only place inside the ship that can be entered; a box for the rooms below was removed in 0.23.0,
// because the hull is narrower than that box at the bow and the stern, so a camera close beside the ship heard the sea as if it were below deck.
VESSEL.sound={rooms:[{name:'wheelhouse',box:[10.2,18.9,10.65,13.25,4.4,2.4],air:.72,dull:270,steel:1}]};
