# Baseline benchmark

Game version 1798395734-8d98 (branch `baseline-2026-12-27`). Run with key 0, "Run benchmark".
Radeon RX 6600, Direct3D 11 through ANGLE, screen 75 Hz (13.3 ms per picture).

## Window, 1378 x 897, 2026-12-27 13:52

| Situation | fps | 1 % low | lowest | late | calculation ms (most) | graphics ms | graphics ms at full speed |
|---|---|---|---|---|---|---|---|
| Normal sailing | 75 | 74 | 74 | 0.0 % | 3.1 (5) | 10.5 | 12.5 |
| Rough sea, state 6 | 75 | 74 | 74 | 0.0 % | 3.2 (6) | 10.7 | 12.2 |
| Storm, sea state 7 | 75 | 74 | 74 | 0.0 % | 3.4 (5) | 12.3 | 13.1 |
| Overcast and rain | 75 | 60 | 38 | 0.3 % | 3.3 (5) | 13.4 | 13.2 |
| Sunrise | 75 | 74 | 74 | 0.0 % | 3.2 (5) | 11.2 | 10.7 |
| Time x10 | 75 | 74 | 74 | 0.0 % | 4.8 (8) | 13.0 | 12.9 |
| Along the coast | 75 | 73 | 73 | 0.0 % | 2.3 (4) | 8.5 | 7.0 |
| Above the reef | 75 | 74 | 74 | 0.0 % | 3.0 (6) | 7.0 | 6.0 |
| High over San Andres | 75 | 74 | 74 | 0.0 % | 2.9 (4) | 8.0 | 4.4 |
| Under water | 75 | 73 | 73 | 0.0 % | 2.0 (8) | 8.5 | 3.3 |

Most expensive steps, normal sailing (11.2 ms): sea 6.38, fog 0.87, hull water and foam 0.76, clouds 0.73, far trees 0.53, ship 0.31.
Memory: 81 pictures, 363 shapes, 86 shaders, script 171 MB. First picture after 1.3 s.
One pause of 5.3 s while the window was left, hidden or covered; that part was measured again.

## Earlier the same day, 11:51, version 1798389881-5835, same window size

75 fps in all 10 situations, lowest 73, 0 % late. Graphics at full speed 3.2 to 11.2 ms, sea 4.99 ms.
So the baseline is slower than that version: up to 13.2 ms, sea 6.38 ms. Cause not measured yet.
Between them: softer wind streaks, water and foam at the hull, wake after "Wake Patterns".

## Large window, about 1920 x 942

Not measured yet.
