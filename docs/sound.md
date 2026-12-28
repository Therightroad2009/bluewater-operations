# Sound of the propellers (0.8.1, 2026-12-28)

Alcon reported an interference-like sound that grew with speed (screen recording, Ahead Flank, camera under water).

- Measured in the recording: above 1.2 kHz the hiss under water rose and fell by 40 % at 18.5 times a second. That is the rate at which the propeller blades pass (221 turns a minute, five blades). The same scene recorded from the game: 34 to 36 % at 18.6.
- Cause: bright cavitation crackle, strongly pulsed by the blade beat. It starts with cavitation, so it grew with the engine order.
- Change in `audio/audio.js`: pulsing of crackle, rush and throb under water much shallower, crackle behind a low-pass filter at 900 to 1,400 Hz. The same pulsing above the water made shallower too.
- Result at Ahead Flank under water, 33 m from the ship: flutter 9 % at 3 to 11 kHz, that band 12 to 15 dB quieter, below 1.2 kHz the same level. At Ahead Standard flutter 21 to 26 % before, 6 to 8 % now. Ahead 1/3 and above the water: levels the same.
- The uneven beat of the diesel engines above the water was corrected in 0.9.0, see below.

Measuring again: `node tools/audio/rec.js game out/ 6,28,3.88,1e6,-6,40` (order, knots, shaft turns a second, thrust, height, metres to starboard), then `python3 tools/audio/flutter.py out/<name>.wav 1-8.8`. These are measurements; nobody listened to the result before it went out.

# Sound of the engines outside (0.9.0, 2026-12-28)

Alcon confirmed the correction under water and reported a similar effect in the exterior view (recording at Ahead Flank).

- Measured: below 120 Hz the engine note rose and fell 8.4, 16.9 and 25.2 times a second (half turns of the engine), 19 % together in the recording, 25 % in the same scene without music. It grew with speed: 12, 15, 22, 25 % at Ahead 1/3, Standard, Full, Flank. The note itself stood 22 dB above its surroundings at 85 Hz, like an electric hum.
- Cause: the made cylinders differed as much at 1,000 turns a minute as at idle.
- Change: unevenness falls from idle to full speed (`v` in `engine`, sounds.js); at speed less of the clean note and the metal rattle, more broad roar; shallower blade beat (audio.js).
- Result: at Full and Flank no beat above the noise any more, note 14 dB above its surroundings instead of 22. The whole sound is 1 to 2 dB quieter at Standard and faster. Under water at Flank nothing new stands out.

`tools/audio/beat.py` prints the beat, `SOLO=engine` before `rec.js` records one group alone.

## No steady hum any more (0.11.1, 2026-12-28)

Alcon still heard the interference outside after 0.9.0 (screen recording, Ahead Flank). Measured in the recording: steady narrow lines at 82.8, 249 and 332.5 Hz, up to 17 dB above their surroundings.
They are the firing rate of the engine and its overtones. Every firing came at its exact moment, so the rumble held a clean note, much like electric mains hum. 0.9.0 had only removed the slow beating.

- Every firing now strays a little from its exact moment (`loose` in audio/sounds.js), so the energy stays in the same range but forms a broad rumble without a note.
- The generator uses the medium engine loop instead of the idle loop played fast, the electric tones in the ship's hum are weaker, and the turbocharger is a soft breath instead of a whistle.
- Measured again at stop and all five orders ahead, beside the ship, aft and on deck: see the numbers with `tools/audio/hull.js` scenes idle, third, twothirds, standard, full, flank, deck, aft.

## Rain and thunder (0.11.1)

- The rain sound follows its strength in level and in character: a drizzle is thin and dull, steady rain a soft hiss, and only from about 35 % a deeper rush of a downpour joins in.
- It changes slowly (about 2.5 s) and unevenly, as showers do. Thunder is about 5 dB softer.

## Levels (0.10.0, 2026-12-28)

- `ui/level.js` makes one line: name, box for the exact per cent, slider. It knows nothing about sound and can be put into the later settings menu as it is.
- The scale ends at 100 % (before: 150 %). 100 % is as loud as 100 % was before. Defaults: every level 100 %, music 75 % (before 0.11.1 All sound was 75 %).
- Since 0.11.1, 100 % means what Alcon had chosen by ear: All sound 75, Engine 85, Sea and hull water 85 and Wind 50 of the former scale (last numbers of `CATS` and `ALL` in audio/audio.js).
- Loudness goes with the square of the value: 75 % is 5 dB below 100 %.
- Levels saved before 0.11.1 are not taken over; the game starts once with the new defaults. The mute state and the music switch are kept.
