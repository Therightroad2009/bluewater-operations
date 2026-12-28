# Sound of the propellers (0.8.1, 2026-12-28)

Alcon reported an interference-like sound that grew with speed (screen recording, Ahead Flank, camera under water).

- Measured in the recording: above 1.2 kHz the hiss under water rose and fell by 40 % at 18.5 times a second. That is the rate at which the propeller blades pass (221 turns a minute, five blades). The same scene recorded from the game: 34 to 36 % at 18.6.
- Cause: bright cavitation crackle, strongly pulsed by the blade beat. It starts with cavitation, so it grew with the engine order.
- Change in `audio/audio.js`: pulsing of crackle, rush and throb under water much shallower, crackle behind a low-pass filter at 900 to 1,400 Hz. The same pulsing above the water made shallower too.
- Result at Ahead Flank under water, 33 m from the ship: flutter 9 % at 3 to 11 kHz, that band 12 to 15 dB quieter, below 1.2 kHz the same level. At Ahead Standard flutter 21 to 26 % before, 6 to 8 % now. Ahead 1/3 and above the water: levels the same.
- Not changed: the uneven beat of the diesel engines (8.3 times a second at full speed), heard above the water.

Measuring again: `node tools/audio/rec.js game out/ 6,28,3.88,1e6,-6,40` (order, knots, shaft turns a second, thrust, height, metres to starboard), then `python3 tools/audio/flutter.py out/<name>.wav 1-8.8`. These are measurements; nobody listened to the result before it went out.
