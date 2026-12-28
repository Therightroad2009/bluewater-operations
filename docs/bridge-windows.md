# Water on the bridge windows (0.15.0, 2026-12-28)

- `game/ship/panes.js`: state of each of the 17 panes (15 of the wheelhouse, 2 in the screens of the wings), wipers, fog. `PANEWATER` in `game/ship/shipmat.js` draws it. The numbers of the panes are the same as in `tools/ship-model/bridge.js`; change both together.
- Tint: 52 % of the light stays in the glass (before 20 %).
- A pane gets wet by rain driven against the side it faces, by bow spray that arrives there (`wetship.js`) and by mist. It dries in wind and sun.
- Drops: three sizes that stand, drops that run down and clear a path, a sheet of water after a hit of spray. Both faces of the glass use the same water, so it fits from inside and outside. A drop shows what is behind the glass upside down. That is sky and sea from the reflection map, not the real picture behind it.
- Splashes (0.17.0): `bowspray.js` follows drops of the bow spray to the glass (`PANES.splash`). In throws higher than 7.5 m a part of the top is carried aft by the wind from ahead; in calm sea nothing arrives. A splash has a place, bursts, runs down, tears open and is taken away by the blade; up to four on a pane. Drops have four sizes with uneven density and shapes that run together.
- Wipers: a stroke begins when enough new water stands in the wiped part, as with a rain sensor. Light rain: single strokes with pauses. Heavy rain, spray: without pauses and faster. No water: they rest. The shader works out for every point how long ago the blade passed.
- Fog on the inside comes in humid air with rain or mist, over minutes of simulated time, first at the edges; less on the panes with a wiper (heated glass).
- Inside the bridge there is no rain and there are no drops on the camera (`PANES.room`).
- The wipers of the model file stand still, so `shipmodel.js` leaves them out and `panes.js` draws moving ones.
- Estimates, chosen by eye: tint, rates, sizes, times, reach of the wipers. No drawing of the real windows is known.
