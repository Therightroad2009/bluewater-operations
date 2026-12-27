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

## Not known yet

Frame rate on the real card. Extra graphics memory is about 60 MB at 1920 x 949 (calculated).

LESSON: `textureGrad` instead of a plain texture read made the sea pass about twice as slow in the test browser.
