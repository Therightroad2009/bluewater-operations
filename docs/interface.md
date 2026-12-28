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
