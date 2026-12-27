# Optimization pass 4: the sea, 2026-12-27

Why: in a 1920 x 949 window the baseline reached only 55 fps in rain and 61 fps in storm. The sea took 9.0 of 14.0 ms.

## Cause

The sea mesh has small triangles, and a graphics card shades each triangle in blocks of 2 x 2 pixels. Counted at 1920 x 949, the long sea calculation ran 1.68 times for every sea pixel.

## Change

`ocean.js` draws the sea in three steps: the mesh writes where the water is, one flat pass works out each pixel once, then the mesh takes the finished colours into the smoothed picture.
`look.js` calls the first two steps, `index.html` connects them. The benchmark (`perf.js`) now also times each drawing step in rain.
Waves, physics, textures, resolution and edge smoothing are unchanged.

## Checks (test browser without a graphics card)

- Time of the sea at 1920 x 949, same moment: 5136 ms before, 2864 ms after (44 % less). Such times do not predict the real card.
- Same moment drawn with both versions, average difference per pixel out of 255: 0.06 to 1.2 over 13 views. The largest differences are moving rain drops and sun glitter. The under water view was close to 0 in the first round; in the repeat, a leftover of the view before it (frozen test clock) disturbed the number in both versions.
- Physics: identical numbers. Flicker 3.89 before, 3.95 after (measured before the last change to how ripple pictures are read).
- Storm and night were compared before that last change as well, not repeated.
- 88 shaders within 16 pictures each; the changed shaders pass the Windows compiler.

## Result on the real card, 2026-12-27 15:08

Radeon RX 6600, Opera, 75 Hz. Now 1920 x 1080, before 1920 x 949, so 14 % more pixels than in the baseline.

| Situation | fps before | fps now | lowest before | lowest now | graphics ms at full speed, before | now |
|---|---|---|---|---|---|---|
| Normal sailing | 74 | 75 | 37 | 73 | 14.3 | 6.7 |
| Rough sea, state 6 | 73 | 75 | 37 | 74 | 14.6 | 6.7 |
| Storm, sea state 7 | 61 | 74 | 37 | 37 | 16.2 | 8.2 |
| Overcast and rain | 55 | 75 | 37 | 74 | 17.9 | 8.8 |
| Sunrise | 74 | 75 | 37 | 74 | 13.4 | 7.5 |
| Time x10 | 61 | 75 | 37 | 73 | 15.9 | 7.6 |
| Along the coast | 75 | 75 | 74 | 73 | 11.2 | 7.3 |
| Above the reef | 75 | 75 | 74 | 74 | 9.3 | 7.3 |
| High over San Andres | 75 | 75 | 74 | 74 | 5.8 | 6.4 |
| Under water | 75 | 75 | 73 | 74 | 5.2 | 4.1 |

Sea, normal sailing: 9.04 ms before, 1.98 now. Rain (9.4 ms): clouds in view 2.37, sea 2.15, fog 1.11.
Storm still had 1.1 % late pictures; its cause is not known, the graphics time leaves room.
Extra graphics memory: about 60 MB at 1920 x 949 (calculated).

LESSON: `textureGrad` instead of a plain texture read made the sea pass about twice as slow in the test browser.
