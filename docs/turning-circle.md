# Turning circle (0.28.0, 2026-12-29)

Alcon measured 500 to 600 m across at Flank and gave 375 to 450 m as the real range, with other speeds changed too. 500 to 600 m is the distance ACROSS the turn, so the range is read as a diameter.

| Speed | before | now | (tactical diameter, 35 degrees of rudder, calm sea) |
|---|---|---|---|
| 28 kn | 626 m | 424 m | |
| 24 kn | 590 m | 408 m | |
| 18 kn | 521 m | 379 m | |
| 14 kn | 491 m | 366 m | |
| 10 kn | 470 m | 360 m | |
| 7 kn | 462 m | 360 m | |
| 4 kn | 460 m | 366 m | |

- `game/content/vessels/pes/vessel.js`: `turnRadius` 232 to 180, `turnGrowth` .75 to .5. `turnLoss` 6 to 4: the ship loses speed in a turn as before, not more.
- `game/ship/helm.js`: the helmsman meets the turn earlier (gain 9 to 12), or the livelier ship would swing past the new course.
- Straight sailing is the same: in the physics test speed, heave and pitch on a steady course differ by less than the sea makes from one second to the next.
- What follows from the tighter turn: at 28 kn the ship leans 12.3 degrees when the turn begins (before 9.1) and 5.9 degrees in the steady turn (before 5.0).
- Measure again: `node tests/turning.js [game folder] [key=value ...]`.
