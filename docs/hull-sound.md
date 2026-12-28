# The ship in the water, as sound (0.11.0, 2026-12-28)

Alcon asked for one system for the whole hull instead of a bow spray sound: bow, forward sides, midship, stern and wake, driven by real movement and waves, different for each place of the listener, and ready for other ships.

**There are no recordings in it.** All water sounds are calculated (`audio/water/material.js`), and nobody has listened to them during the work: they were measured. What is listed under "Recordings that would help" can replace them one by one.

## Files

| File | What it does |
|---|---|
| `audio/water/material.js` | the sounds: 8 loops and 42 short ones in 6 kinds |
| `audio/water/profile.js` | `SHIPSOUND(VESSEL)`: how a ship sounds, worked out from length, beam, draught, displacement and waterline |
| `content/vessels/pes/sound.js` | what cannot be worked out for the PES: her closed rooms |
| `audio/water/listener.js` | distance, wind, hull in between, closed rooms |
| `audio/water/water.js` | the system: nine places on the ship, blows, wake, under water |
| `audio/audio.js` | everything else (engine, propellers, sea, wind, rain, machinery), as before |

The folders of the order (Bow, ForwardSides, ...) are sections in these files, because there are no sound files to put into them.

## Where the sound comes from

- Nothing runs on a timer. `hullwater.js` and `bowspray.js` already measure at 36 places on each side how hard the drawn waves meet the hull. The sound reads these numbers 20 times a second and calculates no waves itself.
- Steady part: bow, forward side (port, starboard), midship (port, starboard), stern, wake, the deep movement of the whole hull, plus water thrown up and falling back. Each has loops of its own. Strength and brightness follow speed, push and white water at that stretch.
- Blows: one sound for each blow the simulation finds, at its place and with its strength. A fall of the bow is a push and a rush; only hard ones slap and burst.
- One whole: a heavy blow stirs up water that then runs aft along the side at the speed of the ship and leaves in the wake. The wake dies away over some seconds when she slows down.
- At most 14 short sounds of the water at once; a store of "budget" lets about three new ones in per second (2.4 with time running fast).
- Standing still there is no flow and no wake, only small waves lapping.

## The listener

- Outside: each part is heard from its place, weaker and duller with distance and against the wind.
- The hull hides the far side: the detour around the edge of the deck gives the loss (Maekawa's rule for barriers), high notes first.
- Wheelhouse: 30 % of the sound outside, nothing bright above about 480 Hz; hard blows come as dull thuds through the steel. The open sea is weaker inside by the same share. Engine, machinery, wind and rain are as before.
- Open deck and bridge wing: nothing special is needed, the rules above give it.
- Under water: a set of its own (air under the bow and in the wake, water along the plating, dull blows). The change takes place within half a metre.

## Another ship

Load its data as `VESSEL` and the profile follows. Rooms and anything to be changed by hand go into `VESSEL.sound`. Try the voice of other sizes: `SIZE=boat` or `SIZE=large` with the tool below (invented sizes, only for the test).

## Measured

`node tools/audio/hull.js game out` records 23 situations, `python3 tools/audio/hull.py out [other folder]` prints them. Water only ("Sea and hull water"), All sound at 100 %:

| Situation | LUFS before | now |
|---|---|---|
| Stationary, calm | -31.5 | -31.4 |
| 4 to 5 kts, calm | -31.1 | -30.0 |
| 14 kts, 1 m waves | -27.3 | -26.3 |
| 23 kts, calm | -25.6 | -24.1 |
| 13 kts, 4.6 m waves | -20.6 | -20.5 |
| Near the bow, 17 kts, 1.9 m | -19.7 | -18.8 |
| Near midship | -20.9 | -18.5 |
| Near the stern | -21.1 | -19.2 |
| 600 m away | -27.9 | -27.8 |
| Bridge wing, 4.6 m waves | -18.7 | -20.4 |
| Wheelhouse, 4.6 m waves | -19.3 | -32.6 |
| Under water | -21.6 | -20.0 |

- Waves from ahead -21.6, from the side -22.1, from astern -22.8, all at 13 kts and 3 m. The ship alone, without the open sea: -25.5, -28.6, -31.0.
- Walking from the bridge wing into the wheelhouse, flying from bow to stern and diving: no jump larger than 4 dB within 50 ms, which is what single waves do.
- No regular pulsing between 4 and 110 Hz in any band above the noise (the fault of 0.8.1 and 0.9.0).
- Small boat against large ship: the deep band stands 5 dB below the bright one for the boat and 4 dB above it for the large ship.
- Nothing clipped.
- Cost: sound thread 11.2 % of one core instead of 10.1 to 10.6 %, main thread 0.05 ms more, 20 times a second (computer without a graphics card). Memory for sounds 45 MB instead of 26. Making the sounds takes 3.3 s of work instead of 2.3, in slices of about 2.5 ms, so the sound starts some seconds later after loading.

## Judged, not measured

Strength of each part against the others, the size rules in `profile.js` and what the wheelhouse lets through are estimates. No sound measurements of a PES frigate are known to me.

## Recordings that would help

Each at 48 kHz, without voices or engine, with a licence for use inside a sold game: bow wave of a ship of 80 m or more from the forecastle; water along the side from a low deck at 8, 15 and 25 kts; stern wake from the quarterdeck; waves against a moored steel hull; heavy pitching from the forecastle; the same from inside a closed bridge; under water beside a passing ship.

Ship, waves and spray are untouched: the physics test gives every digit as before. The new sounds draw their chance from a source of their own, because `Math.random` also feeds the sea.
