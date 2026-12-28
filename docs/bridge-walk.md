# The inside of the bridge and the walk on it (0.16.0, 2026-12-28)

Keys: 3 walk on the bridge, 1 ship camera, 2 free camera. W A S D or arrows walk, the mouse looks (drag, or click once). While walking, the ship does not get these keys.

## Files

- `tools/bridge-room/`: `room.js` builds the room, `tones.js` lists its surfaces, `bake.cpp` calculates the light, `make.sh` runs everything and writes `game/content/vessels/pes/bridge.js`. It needs `ship.json` from `tools/ship-model/build.js`, because the ship around the room keeps the daylight out. The old, simple interior is gone from `tools/ship-model/` and from `model.js`.
- `game/ship/bridge/room.js`: unpacks the model, turns dials, clock, wheel and engine levers, sets the light. `surfaces.js`: the shader and its repeating textures (1024 points each, made at the start). `prints.js`: dial faces, legends, papers on one sheet of 4096 points. `screens.js`: the displays.
- `game/ship/bridge/shades.js`: the roller sunscreens. `glow.js`: haze round the lamps, glow round the displays. `glare.js`: the Sun in the eyes. `game/ui/interact.js`: key F. `game/audio/shade.js`: sound of a sunscreen.
- `game/ui/walkcam.js`: the walking person. `game/audio/steps.js`: footsteps. Motion blur: `streak` in `game/render/look.js`.

## Displays, prepared for later systems

Every display is a mesh and a page (canvas) of its own; the five red read-outs share one. The pages only show what the simulation knows. Nothing on them can be operated yet.

- A new page: change or add an entry in `PAGES` in `screens.js`. `draw(w, h, s)` paints it, `every` is the time between two pictures, `px` its width in points. Values come from `now` in `index.html`.
- `bridge.screens.hit(o, d)` tells which display a ray meets and where on it (0 to 1). Start and direction in ship axes; the eye is `bridge.look.S.b_eye`.
- Only one page is painted in one picture of the game, and only while the camera is near.
- Wheel, levers, hands and needles are separate parts (`bridge.nodes`) with their own axis.

## Light

Three kinds of light were calculated with the shape and are kept apart: daylight through the windows, ceiling lamps, glow of the displays (`light` in `bridge.js`, 2048 points, about 1.5 cm each; small parts keep it at their corners). `room.js` mixes them. By day the ceiling lamps are off. When it gets dark they come on in a dim red, a hooded white lamp lights the chart on the chart table (`TASK` in `surfaces.js`, calculated in the shader), and the displays change to night colours (`NIGHT` in `screens.js`: dark backgrounds, dimmed red, amber for main values and warnings). The Sun through the windows comes from the shadow map of the ship. Mirrored surfaces follow the ray to a simple room of the same size, they do not show the furniture.

## Key F: use what you look at (0.18.0)

`USE.add((o, d) => null or {id, dist, label, use})` in `index.html` registers a finder. `o` is the eye and `d` the direction of view, in ship axes. The nearest thing found wins; its label stands below a small mark in the middle of the picture and F calls `use()`. It works only while walking, not with binoculars or an open chart. The displays can join by a finder that asks `bridge.screens.hit(o, d)`.

## Sunscreens (0.18.0)

One on each of the 15 windows of the wheelhouse, within 2.1 m of the eye, measured along the view (`REACH` in `shades.js`; before 0.21.0 2.7 m). Housing and guides are part of the room model; film and bar are drawn by `shades.js` with the same measures. `state[i]`: `want` 0 or 1, `x` how far it is down, `s` how much the film swings. The hand takes about 1.2 s, slows down before the end and can be turned back at any moment. A closed screen lets 24 % of the light through, stops the sunshine in the room by the shadow map, darkens the room a little and takes most of the glare away. The rear door of the model has a round window with a cover, there are no doors to the wings, so there are no door screens yet.

## The Sun in the eyes (0.18.0)

A soft veil of light towards the Sun, only while its light reaches the eye through a pane: not behind frames, the roof, a sunscreen, clouds or the horizon. The mast and the gun in front of the Sun are not asked. Strongest at a low Sun.

Since 0.21.0 it really hinders: the veil is more than twice as strong and wider, it covers the sea near the Sun and the instruments below the window, and the eye closes itself down (`squint` in `look.js`), so the room falls dark by up to 42 %. With a low Sun hidden by the edge of the roof, its glitter on the sea blinds about half as strongly. A lowered sunscreen takes 86 % of it away; the eye opens again within a second or two. Estimated by eye.

## Walking

1.79 m/s ahead, 1.31 sideways, 1.10 backwards (15 % faster since 0.21.0, 20 % since 0.17.0, Alcon's wish), about 0.2 s to start and to stop, uphill slower. Eyes 1.68 m above the floor, field of view 60 degrees. The body leans against the roll of the ship, a moment late and not completely. The person is a circle of 0.28 m that slides along walls and furniture (`walk` in the model). No running, crouching or jumping. The blur comes only from turning the head, as long as 1/80 s.

Since 0.21.0 the walker feels the sea a little more: the body evens out 54 % of the roll and pitch instead of 68 %, a little later; when the deck starts to tip, the head swings up to 7 cm to the low side; the knees give up to 4.5 cm; uphill costs more speed. The head never comes nearer than 24 cm to a wall or furniture, so nothing is cut open by the view.

## Flicker of displays, dials and labels, corrected in 0.21.0

Labels, louvres, dials and displays lie 1 to 3 mm in front of their panels. The shaders of the room worked out positions in the world first and then moved them to the camera. The world is measured from a fixed point, the ship is 20 km and more away from it, and the graphics card keeps about 7 digits: positions jumped by 2 mm and front and back changed places. The room now uses the position relative to the camera (`modelViewMatrix`), which JavaScript works out with 15 digits. Rule for every new shader on the ship: `projectionMatrix * modelViewMatrix * position`, never `viewMatrix * modelMatrix`.

## Binoculars (0.17.0)

Key B lifts them and puts them down (`GLASS` in `walkcam.js`): 7 times nearer, one round field, held on the horizon by hand with a small tremble, slow walk, slower mouse. The dark round it is an element `#bino` below all panels. Drops on the pane stay sharp, although a real eye would not see them so near. To be polished with Alcon.

## No gaps

The windows have linings from the frame to the rubber, and dark plates lie behind the wall, ceiling and floor joints. Checked with 6 million rays from inside: none leaves the room except through a pane.

## Known, and not known

- Front half of the room: after Alcon's photograph, sizes estimated from it. Back half (tactical table, chart table, racks, door, rails): common practice, not from a picture.
- Texts on buttons and labels are general words, not the real labels.
- Walking figures, brightness, colours, strength of haze and glare, the sunscreens' film, sizes and speed are estimates. Nobody has listened to the footsteps and the sunscreens, only their level was measured.
