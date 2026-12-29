# The list of the ship and Unit Reference (0.27.0, 2026-12-29)

A right click on the PES, in the 3D picture or on the chart, opens a list like the one of a waypoint, with one entry for now: Unit Reference. More entries: `NAV.ship.push([id, text, hint, () => possible, () => do it])`. A right click that turns the camera does not open it. All about the window: [unit-reference.md](unit-reference.md).

# Look, cursor, hover boxes and sounds of the interface (2026-12-27)

The layout was not touched: 1,654 places and sizes in four window sizes are the same as before (`node tests/layout.js game <older copy>`). One line is new: the level "Interface" under Sound levels.

## Where things are

| File in `game/` | What it does |
|---|---|
| `ui/identity/theme.css` | the only place for colours, lines, corners, shadows, text levels, states and timing |
| `ui/identity/fonts.css` | both fonts, written into the style sheet (made by `tools/interface/fonts.py`) |
| `ui/identity/identity.js` | colours for canvases, and the rule that keeps every text at its old width |
| `ui/identity/cursor.js` | draws the 12 cursors and the click ring |
| `ui/identity/hints.js` | the hover box: when, where, how |
| `ui/identity/hint-texts.js` | what the hover boxes say |
| `ui/identity/seen.js` | finds the ship or an island under a resting mouse |
| `audio/ui/pack.js` | the sounds (made by `tools/interface/sounds.js`, WAV files in `assets/audio/ui/`) |
| `audio/ui/interface.js` | which action gives which sound |

A new panel only needs class `box`, ordinary buttons and lists, one line in `hint-texts.js` and, for a special sound, one line in `KIND` in `interface.js`.

## Fonts

- Saira for names, buttons and explanations, JetBrains Mono for values, times and coordinates. SIL Open Font License, all weights from 400 to 700, Latin letters with accents.
- The old interface was made for letters of one fixed width (Consolas on Windows). The value font is scaled to exactly that width; every text in the other font sits in a space as wide as before.
- The warning sign stands only in JetBrains Mono.

## Cursor

- The pictures are handed to the browser as real mouse cursors, not drawn by the game. So there is no delay and no offset, also when the picture rate drops. Drawn again when screen or scaling changes. If a picture fails, the ordinary cursor is used.
- States: base, use, press, select (waypoint), drag (chart), hold, exact (waypoint and measuring tool, wind ring), text, four resize directions, off. The interface has no windows that can be resized yet: only the horizontal one is in use, on sliders.
- 32 x 32 points at most, because browsers show larger cursors as the ordinary one near the window edge.
- Not reachable: the calendar that opens from the date field belongs to the browser.

## Hover boxes

- Order: title (with key), one sentence, values, what a click does. Shown after 0.42 s, after 0.11 s when moving on to a neighbour, 0.85 s in the picture of the sea. Gone at once with a click, key, wheel or when the mouse leaves.
- Stand beside their panel, never on it, and stay inside the window. On the chart and the sea they stand beside the mouse.
- Values are read four times a second while a box is open; nothing runs while none is.
- Buttons that do nothing without a selected waypoint, and the benchmark while it runs, now look switched off. What they do is unchanged.

## Sounds

- 17 short sounds in 9 kinds, 48 kHz, 16 bit. Loudest 20 thousandths of a second between 300 and 6,000 Hz, measured in the running game: hover about -41 dB, sliders about -41, click, selection, switches, back about -27 to -31, confirmation about -27. Sea and ship at sea state 4, usual camera: -30 dB on average.
- They go to the loudspeaker beside the sound of the sea and the ship, whose levels and filters are unchanged. Mute and "All sound" count for them too.
- At most four at once, the same one not within 45 thousandths of a second, sliders in 20 steps, no hover sound while a button is held. Steering by key and changes made by the game itself are silent.

## Compass, clock, map (0.6.1, 2026-12-27)

- `game/ui/compass.js`: the middle and the number are the direction of the camera, from true north. Small hull: the ship's bow. Amber diamond: ordered course. Out of sight, both turn into arrows at the edge. The line shows seven sea colours, one for each seventh of the horizon.
- It follows the camera with a spring without overshoot, is drawn again only when something has moved (0.1 ms without a graphics card), hides while the chart is large, and moves below the bar of the free camera.
- Clock: 1630L local, 2130Z Zulu. Knots are written "kts" everywhere.
- Map at the top right: up to 420 points wide (before 340). Its width stands in `--inset` in `index.html` and in `inset()` in `ui/ui.js`; both must stay the same.
- Since 0.7.0 no text of the game can be marked, copied or dragged; fields for typing work as usual, and the result of the benchmark can still be copied (`theme.css`).

## Tactical map, Backspace, clock hands (0.8.0, 2026-12-28)

- Signs follow the NTDS table (Naval Tactical Display System) chosen by Alcon. Friendly signs are blue circles; own ship is the surface circle with a plus inside (`symbol` in `ui/map.js`, colour `LOOKS.own`). Later contacts: hostile red and angular, unknown yellow and square.
- Changed in 0.9.0, see below: look of the ship sign, no tool panel, no north arrow.
- The cone starts at the centre of the ship in the ship camera, without a dot (since 0.9.1). In the free camera it starts where the camera really is. It shows the direction and the width of its picture, and gets wider and shorter when the camera looks down. A ring marks the camera as soon as it stands apart from the ship. Is the camera outside the chart, an arrow at the edge shows where. The length of the cone is not the visibility.
- Removed at Alcon's wish: range rings, the coordinates written on the chart, the mute button. The key M still mutes; its state stands in the hover box of "Sound levels".
- The chart moves in every picture. Depth lines and coasts stand on a picture of their own, 1.5 times as wide and high as the chart, which is only shifted; a new one is drawn beside it in portions of about 1 ms. When nothing in the chart changes by at least 1/50 of a point, nothing is drawn.
- The wheel zooms at the mouse, or at the ship while the chart follows her. The chart rolls out after a drag. Depth numbers belong to fixed places of the sea.
- The small picture of the sea beside the large chart: dragging there turns the camera. (Until 0.10.0 a click went back to it; removed at Alcon's wish, only Tab changes the view.)
- Backspace hides and shows all panels (`body.bare` in `theme.css`, `UI.hidden`); in a field for typing it deletes as usual. With the large chart open, the chart stays.
- Clock: the hands follow the time continuously and are drawn for every picture; ring and marks once.

## Route and ship sign (0.9.0, 2026-12-28)

- Ship sign after Alcon's pictures: cyan circle with a full cross, no dark edge, no filling, a short line for the heading, "PES (FFG)" always beside it. Selected: four corners. The long heading and track lines are gone with it.
- In the ship camera the ship is always the selected one on the chart. In the free camera a click on the ship in the picture selects her (`pick`), a click elsewhere switches mouse look as before.
- Right click on the large or small chart: new route to that place. Shift and right click: one more place at its end. The helmsman steers along it by the ordered course (`steer` in `ui/map.js`) and at the end orders All Stop and holds the last course (since 0.14.0, before that the engines went on). A place counts as reached within 180 m, when the ship has passed it within 450 m, or after four minutes of circling within 500 m.
- Rudder or course by hand stops following: broken line. Enter, or a new place, lets the helmsman go on.
- A click on a square selects it (green), a second click lets it go, Delete removes it.
- Since 0.10.0 all of this works on the small chart beside the 3D picture too. A left click never changes between the 3D picture and the chart (since 0.10.1): only Tab and its button do. In the ship camera the ship stays selected on the small chart, also beside a selected square.
- Drag in one step: press on any square and move (more than 5 pixels); it is selected by that.
- ETA always stands beside every square: way along the route divided by the speed over the ground (evened out over 4 s), local or Zulu like the clock, +1 for the next day. Without way on the ship: `--`. Worked out again at most every 0.4 s, or at once when the route changes. Near the right edge the words stand on the left.
- Right click on a square opens its list (`#wpmenu`; the lines are the table `LIST` in `ui/map.js`, one entry for each new option). A click beside it, Escape, the wheel or a new window size closes it, and that click does nothing else.
- Loop: needs two places. After the last place the ship steers to the first again; nothing is dropped, the closing line is drawn, lines she is not steering now are paler, and the ETA is that of the next time she reaches the place. Loop off: places already passed in this round are dropped and she sails the rest. A new route by plain right click ends the loop.
- The small chart can be dragged. A middle click, or two clicks on the large chart, brings the ship back to the middle; so does closing the large chart.
- Removed at Alcon's wish with the tool panel: measuring, plus and minus buttons, and the fields for a current. The current itself still exists in the program (`NAV.set`, `NAV.drift`) and is 0.
- Scale line (0.10.1): in the bottom left corner; on the large chart just above the panel of the ship (`foot` in `ui/map.js`), at the very bottom while the interface is hidden. Distances are written "nmi".

## Time beside the clock, pause (0.12.0, 2026-12-28)

- `#pace` stands to the right of the clock and is as high as the clock. From top to bottom: 30×, 10×, 5×, 1×, pause. The marks on the left are lit up to the chosen speed. The group TIME in the bottom bar is gone, so the bar is narrower and stays centred.
- Pause: button or key P. The chosen speed stays marked by its frame; pause again goes on with it, a click on a speed goes on with that one. A right click on a speed still means one step slower.
- `UI.rate` is the simulated time for each real second (0 in a pause), `UI.paused` and `UI.pause(true or false)` belong to it. `#tc` keeps the chosen speed. The benchmark ends a pause.
- What stands still: ship, waves, spray, foam, wake, rain, lightning, clouds, fog, flag, propellers, clock, weather, route. What goes on: camera, free camera, chart, hover boxes, the ordered engine step, rudder and course, music and interface sounds. Changes of weather with a duration and a new sea state begin when the game goes on; "Instant", cloud cover and time of day show at once.
- The main loop has three times: `dt` real, `sdt` simulated, `wdt` real for small things in the world and 0 in a pause.
- The sounds of the world fade out in a pause and come back after it.
- On screens where Windows enlarges texts the picture was drawn too large; that is corrected (order of two lines in `layout`, ui/ui.js).

## Chart tools, fewer hover boxes, end of the route (0.14.0, 2026-12-28)

- Bar `#pen` with five buttons: Ruler, Marker, Circle, Erase, Ownship. In the 3D view it stands below the small chart and is as wide; with the large chart open it stands in the middle above the panel of the ship (`under` in `ui/ui.js`). Backspace hides it.
- Changed in 0.22.0: every tool is good for one drawing, see below.
- Drawings belong to a place on the sea (latitude, longitude), stand on both charts and are not saved: a new start of the game begins without them.
- Ownship is lit while the chart is locked on the ship. Dragging the chart lets go; a click locks again. Going back to the 3D view locks as before.
- The chart is still drawn only when something on it changes (`ink` counts changes of the drawings).
- Hover boxes: none on compass, time compression, chart, chart tools and waypoint list. The clock only says "Click for Zulu time", or "Click for local time" while it shows Zulu.
- At the last place of a route (no loop) the engine order goes to All Stop (`NAV.arrived`). The helmsman holds the course over the ground of that moment while she has way on. A place deleted by hand does not touch the engine; an engine order astern or stopped stays as it is.

## Camera keys, chart position (0.15.0, 2026-12-28)

- Key 1: ship camera. Key 2: free camera. Key 3 is kept for the walk on the bridge and does nothing yet.
- The group View in the bottom bar is gone (chart, camera behind the stern, reset, free camera). Tab opens the chart. The camera that follows the stern and the reset of the camera went with their buttons.
- No hover box over the ship in the 3D picture; the islands keep theirs.
- Since 0.19.0: none on the read-outs at the top left, which now show HDG, SPD, KEEL, POS and WIND only. The short cyan line on the hover box is gone, its border has one colour.
- Changing between chart and 3D view keeps place and scale of the chart. Only the button Ownship, a middle click or a double click on the large chart bring it back to the ship. This replaces the older rule that closing the large chart locks it.

## Drawing tools for one use, points, field of view (0.22.0, 2026-12-28)

- A click on Ruler, Marker, Circle or Erase lights the button and changes the cursor: a cross with the sign of the tool. After ONE drawing (or one thing erased) the tool goes out. The same button, Escape or a right click puts it away unused; Escape first drops an unfinished drawing.
- Ruler and circle: click at both ends; press, pull and let go works too. Marker: one click. Erase: one click on a drawing; a click beside everything keeps the tool.
- Lock on ships: nearer than 17 points to a ship the end jumps to her middle and follows her from then on, on both charts. `NAV.units()` in `ui/map.js` gives all ships on the chart; today only ownship. Contacts only have to be added there.
- Lock on drawings (0.22.1): the same within 13 points of a ruler end, the middle or rim point of a circle, or a marker. The new end joins that point and moves with it when it is pulled. If the first drawing is erased, the other stays in place. Two drawings can never hang on each other in a ring (`leans`).
- Points: ruler ends, middle and rim of a circle, and markers can be pulled with the mouse, also onto a ship or away from her. A click chooses a point, Delete removes its drawing. A circle keeps its radius when its middle moves.
- Field of view: Shift and wheel in the ship camera and the free camera, 15 to 80 degrees of picture height, 55 as before at the start. Both cameras share it; the walk on the bridge keeps its own. The cone on the chart is calculated from the same number.
- The bar of the free camera (speed, position, buttons to ship and islands, keys) is gone at Alcon's wish. The keys work as before.
- Bridge: the line "F Lower sunscreen" goes away after 1.25 s of looking (2 s in 0.22.0) at the same window; the small mark stays, F still works, and the line comes back at the next look (`READ` in `ui/interact.js`).
- Edges of the picture: a soft blur towards edges and corners in all cameras (`rimsoft` in `render/look.js`), 0.5 % of the picture height in the corners. The interface stays sharp. EST: strength by eye.

## The camera follows the mouse directly (0.24.3, 2026-12-28)
- Alcon's video showed the ship camera swinging the wrong way after a fast sweep. It trailed the mouse by 0.2 s and always took the shorter way round, so more than half a turn behind it went backwards. Now it trails by about 0.03 s and always turns the way and as far as the mouse went (`turn` in ui/camera.js). Zoom and height still glide.
- `CAM.speed` scales every view that the mouse turns. `CAM.lock` asks for the raw way of the mouse when looking around without a button.
