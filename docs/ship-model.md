# PES 10714CO: new exterior model, materials and wetness, 2026-12-27

## What is in it

- `game/content/vessels/pes/model.js`: the packed mesh, 332,748 triangles and 434,363 points (the first model: 30,694 triangles). `game/content/vessels/pes/shipmap.js`: one surface map, 4096 x 4096, about 41 points per metre: shade, edges, corners, water runs.
- `game/ship/shipmodel.js` (new): unpacks the mesh and draws it from one shared list. Small fittings (bolts, rails, ladders) cast no shadow, are not in the mirror image and disappear beyond 340 m.
- `game/ship/shipmat.js`: 14 materials: painted hull, underwater hull, deck coating, panels, weapons, bare metal, dark metal, rubber, louvres, radomes, markings, draught marks, window glass, sensor glass. The inside of the bridge is a model of its own since 0.16.0: `docs/bridge-walk.md`.
- `game/ship/wetship.js`: water on the whole ship. Two layers, a film that runs off and dampness that dries.
- `tools/ship-model/`: the scripts that make the model. `THREE_JS=<path to three.cjs> bash make.sh <old model.js> <work folder> [rays]`. Needs node, python (numpy, pillow, xatlas) and g++.

## Size and place

Length 107.5 m, beam 14.02 m, draught 3.93 m, as before. Origin, scale and the reference numbers of the physics were not touched.

## Wetness: what causes it

Sea level at each place of the hull, every contact of the bow spray, drops that land on deck, fine spray carried aft by the wind over the deck, rain by the direction a surface faces, dense fog.
Drying depends on wind, sun and rain, in simulated time. Measured: plating dry about 1 minute after rain in sun, decks after 2 to 4 minutes (longest without sun). The times are chosen by eye.

## What is known and what is not

From the Janes picture supplied by Alcon: general arrangement, weapons, sensors, boats, rails on the flight deck, ladders on the sloped front.

NOT confirmed, please correct when better information exists:

- Type of the 40 mm gun on the hangar and the 30 mm gun in front of the bridge (Janes marks both "not confirmed").
- The Rigel R-ESM and the LRAD are not drawn in the picture and are therefore not modelled.
- Bridge interior: consoles, chairs and their places follow common practice. No plan has been published that I know of.
- Safety rails on the bridge roof and mast platforms, positions of doors, hatches, louvres, drain openings, lashing points and draught marks: common practice, not from a drawing.
- No hull number and no name, until Alcon gives them.

## Checks (test browser without a graphics card)

- Physics, sea, deck water, spray and random numbers: identical to the version before.
- 88 shaders as before, all within 16 pictures; the ship's shaders pass the Windows compiler.
- Draw calls in normal sailing: 95 before, 90 now. Triangles per picture: 425,000 before, 939,000 now.
- Processor time per picture: 3.6 to 9.0 ms before, 3.0 to 9.0 now (the same within scatter). Wetness: 0.004 ms per picture. Time to start: 8.0 s before and now.
- Drawing the ship without a graphics card: 270 ms before, 505 now; mirror image 310 and 405; whole picture about 3,500 and 3,850 (10 % more). Such times do not predict the real card.
- Looked at from all sides and close up at midday, in the afternoon, at sunset, dawn and twilight, in overcast, fog, rain and storm, with spray at 27 knots, and under water. Pictures: `docs/ship-model/`.

## Also repaired

- Rain: a bright mark of the sun on wet plating under closed cloud.
- Under water: a thin bright line at the horizon. It came with optimization pass 4.

Real card: not measured yet.

## Second round, 2026-12-27 evening
- Bridge front rebuilt after a photo of the real bridge: three front windows, one long console, displays, instrument box, strip lights, high-back chairs. The rear half is not in the photo and stays an assumption.
- Bow: the lining inside the bulwark ended in a step at x = 51.27 and left a gap. Closed.
- Rails, wires and antennas thinner than about a third of a pixel broke into dots. They are now drawn at least that wide (at most ten times their size), from the attribute `thin`. A gentle edge step in look.js (`soften`) works on the ship only.
- Lids, hatches and gun housings shed water: they get damp, but the water calculated on the deck no longer lies on them as a pool (`lid` in shipmat.js). Before, whole VLS lids turned into dark mirrors with a hard border.
- Foam (hullwater.js): the bow wave throws a sheet along the hull that breaks and thins out towards the stern, after photos of the real ship at speed.
- Clouds (clouds.js): a low heap beside a tall one is now shaded from the average around it; before it looked like a pale ball in front of the dark cloud.
- Checks: ship movement identical, 88 shaders within 16 textures, 29 changed shaders pass the Windows compiler, drawing time without a graphics card 2,734 ms (before 2,768), flicker 1,447 bright dots per picture (before 1,664). A real graphics card has not been measured.

## 76 mm gun (0.21.0, replaced in 0.28.1, see below)

The side walls of the housing were slightly bent: their upper and lower edges ran in different directions, so each wall was built from two triangles with a crease, which light showed as a slanting line. Every wall is one flat plate now (`plan` in arms.js); the sizes changed by at most 5 cm. The surface map was worked out again.

## Shadows and the low Sun on painted plates (2026-12-27, 22:30)

- Before: one square shadow picture of 150 x 150 m with 2048 x 2048 points, 7 cm apart, and every shadow moved 25 cm away from its object. The points showed as a staircase.
- Now the picture is turned along the ship and cut to its size as the light sees it, 2048 x 4096 points, 1 to 3 cm apart (`shadowFit` in `index.html`). Shadows start 5 cm from the object.
- The edge is calculated from the real size of the Sun (half a degree): sharp near the object, up to 13 cm soft farther away (`getShadow` in `shipmat.js`). The full average is only taken near an edge.
- The shadow of the ship on the sea uses 15 points in a circle instead of 9 in a square.
- The low Sun mirrored at a flat angle in a painted plate was far brighter than white: an evenly white plate with a hard outline and a square glow. The part of the reflection above the brightness of a sunlit wall is now compressed. Glass is unchanged, wet places may still shine more.
- Cost: drawing time without a graphics card 1,565 ms against 1,412 ms per picture at full speed ahead (+10.9 %, just above the limit of the speed test). It comes from the edge work on the ship's surface; the size of the shadow picture makes no measurable difference. Not measured on a real card yet.

## Corrections of 0.28.0 (2026-12-29)

- Walls whose corners do not lie in one plane no longer show a slanting crease: `K.loft` and `K.tower` mark them as `bent`, and each corner gets its own direction (kernel.js). This cleared the hangar side, the roof edge of the bridge, the funnels, the bridge wings and the mast.
- Stern: the side plating follows the lean of the transom (`XT` in deck.js). Before, a sliver of plating stood out behind the corner.
- Bridge wing window: the pane is one flat sheet. Rail frames beside the 30 mm platform and the machine guns on the wings are gone; the target sight stands forward of the side door.
- Funnel ladders follow both slopes of the wall (`F.wallLadder`).
- Anchors: the deck has a real hole with a collar, the hawse pipe runs down to its mouth in the anchor pocket, and the chain goes link by link from the windlass to the ring of the anchor (fit.js). The deck pipe moved 1.3 m aft, straight above the anchor. EST: place and size of the pipe.
- 341,104 triangles (before 333,011), most of them the new chain.

## The 76 mm and 40 mm guns (0.28.1, 2026-12-29)

- `tools/ship-model/guns.js`, drawn after the photographs Alcon sent. Shields are bodies enclosed by planes (`K.convex`), so every plate is flat. 76 mm: two halves with a slot, turning drum with a bolted ring, recoil cylinder, flange with lifting eye, polished sleeve, round fume extractor, stepped barrel with rifled bore, ejection chute, cables, foot ring of bolted plates. 40 mm: upper and lower plates that meet at a level line, black drum, bellows, flash hider, box above and camera below the barrel, ribbed foot ring.
- One material, `gun`, with five surfaces chosen by the word after `~` in the name of a part: shield paint, black enamel, polished steel, worn foot plates, drum (shipmat.js). Both guns cost one more drawing step for the solid parts and one for the small fittings.
- Left out on purpose: the drawing of a bear and the cloth cover on the muzzle. Kept: the small Strales radar dome on the roof, which the photographs do not show.
- EST: sizes of all small parts, amount and place of the wear. Overall size as in the first model.
- 404,902 triangles in the whole ship (0.28.0: 341,104). About half of the new ones are bolts and other small fittings, which cast no shadow and disappear beyond 340 m. Time per picture without a graphics card: 1,364 ms, 0.27.0 in the same run 1,404 ms, so no measurable cost. A real graphics card has not been measured.
