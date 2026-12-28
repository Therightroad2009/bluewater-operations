# Water on the bridge windows (0.15.0, 2026-12-28)

- `game/ship/panes.js`: state of each of the 17 panes (15 of the wheelhouse, 2 in the screens of the wings), wipers, fog. `PANEWATER` in `game/ship/shipmat.js` draws it. The numbers of the panes are the same as in `tools/ship-model/bridge.js`; change both together.
- Tint: from outside 64 % of the light from the room stays behind the glass (0.17.0: 52 %), so the windows look dark. From inside the glass is clear: 3 % (0.18.0). Ships' rules (SOLAS V/22) forbid tinted bridge windows; the dark look of real ones comes from the dark room and the mirrored sky.
- A pane gets wet by rain driven against the side it faces, by bow spray that arrives there (`wetship.js`) and by mist. It dries in wind and sun.
- Drops: three sizes that stand, drops that run down and clear a path, a sheet of water after a hit of spray. Both faces of the glass use the same water, so it fits from inside and outside. A drop shows what is behind the glass upside down. That is sky and sea from the reflection map, not the real picture behind it.
- Splashes (0.17.0): `bowspray.js` follows drops of the bow spray to the glass (`PANES.splash`). In throws higher than 7.5 m a part of the top is carried aft by the wind from ahead; in calm sea nothing arrives. A splash has a place, bursts, runs down, tears open and is taken away by the blade; up to six on a pane. Drops have four sizes with uneven density and shapes that run together.
- 0.21.0: only the glass round a splash gets wet. It spreads within about half a second and thins out at the end instead of vanishing. A sheet over the whole pane needs a lot of water and rises and drains slowly (`load`, `film`). The wipers wait .8 to 1.7 s after the water has come, each pane its own time.
- 0.21.0: no edge of a drop is sharper than a pixel, and a drop smaller than a pixel only counts by its size. Before, small drops sparkled from afar.
- 0.21.0: traces of use on the inside of dry glass (`paneM`): dust and salt, thicker at the frame and outside the arc of the wiper, spots of dried drops with a rim, dried runs, fine scratches along the arc of the blade, the line of dirt where the blade ends. Faint under an even sky, clear against the Sun. After pictures of old glass from Alcon.
- 0.21.0: sound of the splashes, heard on the bridge only: `game/audio/glasshit.js`, measured with `node tools/audio/glasshit.js`. Calculated, nobody has listened yet.
- Wipers: a stroke begins when enough new water stands in the wiped part, as with a rain sensor. Light rain: single strokes with pauses. Heavy rain, spray: without pauses and faster. No water: they rest. The shader works out for every point how long ago the blade passed.
- Fog on the inside comes in humid air with rain or mist, over minutes of simulated time, first at the edges; less on the panes with a wiper (heated glass).
- Inside the bridge there is no rain and there are no drops on the camera (`PANES.room`).
- The wipers of the model file stand still, so `shipmodel.js` leaves them out and `panes.js` draws moving ones.
- Estimates, chosen by eye: tint, rates, sizes, times, reach of the wipers. No drawing of the real windows is known.
