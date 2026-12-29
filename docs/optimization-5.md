# Optimization pass 5: stutters, start, shaders (0.24.0, 2026-12-28)

Measured in the test browser without a graphics card, same moment, before (0.23.1) and after. The real card is not measured yet.

| | before | after |
|---|---|---|
| Time until all sounds are ready | about 23 s | about 8 s |
| Script time per picture in the first minute, median / slowest | 6.1 / 72 ms | 2.6 / 4 ms |
| Longest stop while the islands load | 609 ms | 31 ms |
| Shader programs built in the middle of the game on the first storm / first time under water | 5 / 13 | 0 / 0 |
| Shader programs in all (test) | 93 | 79, then 95 because all are built at the start |
| Memory thrown away per picture | 310 KB | 251 KB |
| Drawing time per picture | 1525 ms | 1520 ms (no change) |

## Changes

- **Sounds** are calculated by two helpers beside the game (`audio/worker.js`). Before, every picture gave them 2.5 ms, and single steps took up to 70 ms. Where helpers are not allowed the old way is used.
- **Mirror image of the ship:** water is cut off by the front plane of the mirror camera (`cutAtWater` in index.html) instead of a second set of 14 shaders.
- **Islands:** heights go to the card in strips; shelter from waves is worked out before an island is shown; forests are planted 2 ms at a time (`island.js`, `trees.js`).
- **PASSES** (index.html): drawing steps that are not needed at once are built with the first picture. A new pass of this kind should be added to the list.
- About 40 leftovers removed (values and arguments nobody used).

## Checks

Physics identical. 9 of 11 pictures the same. Two references renewed: `half-under` (a faint line in the ship's mirror image when the eye is exactly at the surface, average 0.09 of 255) and
`san-andres`: the old reference was drawn before the shelter from waves had reached the picture, because the test skips drawing during its run-up. The shelter values themselves are equal in both versions (compared directly).
