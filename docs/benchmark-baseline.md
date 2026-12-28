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

## Large window, 1920 x 949, 2026-12-27 13:56, Opera, started from the folder

The browser reported a 60 Hz screen, but the pictures came at 75 per second.

| Situation | fps | 1 % low | lowest | late | calculation ms (most) | graphics ms | graphics ms at full speed |
|---|---|---|---|---|---|---|---|
| Normal sailing | 74 | 37 | 37 | 1.6 % | 4.3 (12) | 13.0 | 14.3 |
| Rough sea, state 6 | 73 | 37 | 37 | 2.5 % | 2.8 (4) | 13.2 | 14.6 |
| Storm, sea state 7 | 61 | 37 | 37 | 22.1 % | 3.0 (4) | 16.1 | 16.2 |
| Overcast and rain | 55 | 37 | 37 | 37.1 % | 2.9 (5) | 18.1 | 17.9 |
| Sunrise | 74 | 43 | 37 | 0.8 % | 2.8 (4) | 12.9 | 13.4 |
| Time x10 | 61 | 37 | 37 | 22.5 % | 4.5 (7) | 15.7 | 15.9 |
| Along the coast | 75 | 74 | 74 | 0.0 % | 2.1 (5) | 11.7 | 11.2 |
| Above the reef | 75 | 74 | 74 | 0.0 % | 2.9 (4) | 9.1 | 9.3 |
| High over San Andres | 75 | 74 | 74 | 0.0 % | 2.7 (4) | 6.9 | 5.8 |
| Under water | 75 | 73 | 73 | 0.0 % | 1.6 (3) | 7.1 | 5.2 |

Most expensive steps, normal sailing (14.0 ms): sea 9.04, clouds 1.09, fog 0.84, hull water and foam 0.76, far trees 0.37, edge smoothing 0.32, final picture 0.30.
Along the coast (10.9 ms): sea 5.91. Under water (5.9 ms): sea 2.29.
Longest calculations: 11 to 12 ms, of which "flag, sound" 8 to 9 ms, only in the first situation.
Memory: 79 pictures, 315 shapes, 86 shaders, script 202 MB. First picture after 1.1 s.

## Windows program 0.4.0 (Electron), 1920 x 1080 full screen, 2026-12-27 22:21, Radeon RX 6600, 75 Hz

Same game files as version 1798424363-4439 of the page.

| Situation | fps | 1 % low | lowest | late | graphics ms at full speed |
|---|---|---|---|---|---|
| Normal sailing | 75 | 73 | 73 | 0.0 % | 9.1 |
| Rough sea, state 6 | 75 | 73 | 73 | 0.0 % | 9.1 |
| Storm, sea state 7 | 75 | 74 | 74 | 0.0 % | 10.5 |
| Overcast and rain | 75 | 50 | 25 | 0.3 % | 10.8 |
| Sunrise | 75 | 74 | 74 | 0.0 % | 10.0 |
| Time x10 | 75 | 74 | 74 | 0.0 % | 10.3 |
| Along the coast | 75 | 74 | 74 | 0.0 % | 7.6 |
| Above the reef | 75 | 74 | 74 | 0.0 % | 7.6 |
| High over San Andres | 75 | 74 | 74 | 0.0 % | 6.8 |
| Under water | 75 | 74 | 74 | 0.0 % | 4.3 |

Normal sailing, all steps 9.2 ms: sea 2.21, clouds 1.11, fog 0.98, hull water and foam 0.78, ship 0.74, far trees 0.72, final picture 0.47. Shadows +0.2 ms.
Memory: 87 pictures, 399 shapes, 88 shaders, script 226 MB. First picture after 5.7 s.
