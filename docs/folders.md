# Folders of the game (migration stage 5, 2026-12-27)

Files were only moved. The program code is unchanged except for the paths in `index.html`, `land/island.js`, `land/towns.js`, `ui/map.js` and `weather/env.js`.

| Folder in `game/` | What is in it |
|---|---|
| `index.html` | page, style, keys, instruments, main loop (to be split later, one part at a time) |
| `lib/` | three.js r149, own copy |
| `core/` | geodesy and operating area, frame pacing and benchmark |
| `render/` | final picture, sun glitter, drops on the glass |
| `ocean/` | sea, whitecaps, wake, water moved by the hull, light in water, under water |
| `atmosphere/` | light and rain, clouds, cloud pictures, fog, Sun, Moon and stars |
| `weather/` | the one source of wind, waves, cloud and rain |
| `land/` | terrain, islands, reefs, shore spray, trees, towns |
| `ship/` | physics, helmsman, propulsion, mesh, surfaces, wetness, water on the sides, anchor pockets, deck water, bow spray, flag; `ship/bridge/`: the inside of the bridge and its displays, see `docs/bridge-walk.md` |
| `audio/` | calculated sounds and their mixing; `audio/water/`: the ship in the water, see `docs/hull-sound.md`; `audio/ui/`: sounds of the interface; `audio/music/`: music and its player, see `docs/music.md` |
| `ui/` | clock and menus, tactical map, cameras; loading screen, pause menu, settings and keys, see `docs/menu.md`; `ui/identity/`: look, fonts, cursor, hover boxes, see `docs/interface.md` |
| `content/vessels/pes/` | data of the PES frigate: values, mesh, surface map, inside of the bridge |
| `content/maps/san-andres/` | data of the area: depths, shorelines, climate, islands, towns |

## Rules

- `content/` holds data, the other folders hold program code. A second ship or map gets a folder of its own beside the first.
- The order of the script lines in `index.html` matters: the parts talk through a shared store and must be created in this order. Moving a file never means moving its line.
- Paths in the code are relative to `index.html`, not to the file they stand in.
- `missions/` and `encyclopedia/` from the audit are not made yet, because nothing belongs in them.

## Still open

- Stage 6: ship size and similar numbers still stand in several program files, not only in `content/vessels/pes/vessel.js`.
- Stage 7: names and places of the map still stand in `land/island.js`, `ui/map.js`, `core/geo.js`, `core/perf.js` and `index.html`.
- `weather/env.js` contains rules made for this area; `content/maps/san-andres/climate.js` holds the averages.
