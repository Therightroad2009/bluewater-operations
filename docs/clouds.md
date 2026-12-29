# Clouds (0.26.0)

Files: `game/atmosphere/clouds.js` (shapes, light), `skycache.js` (the pictures the clouds are drawn into), `sky.js` (Sun, heights, colours), `game/weather/env.js` (which clouds a weather brings, wind aloft).

## What was wrong before
1. Every low cloud shared one base, and middle and high clouds were flat sheets at 4,300 and 9,600 m. Between about 3 and 9.6 km nothing had volume.
2. Cut edges and the round disc in a grey sky: the search for cloud stopped at a fixed limit where the noise could still make cloud, and three height profiles had steps.
3. When pictures were joined from frame to frame, all cloud was taken to be at one height.

## Families
| Level | Base, EST | How it is made |
|---|---|---|
| Cumulus | 450 to 1,500 m by weather, small heaps up to 260 m higher | weather map (own cell, height and life each), flat thin base, firm head, billows of 3D noise |
| Stratocumulus, stratus | 450 to 1,250 m | thickness in the same map, rolls or even sheet |
| Altocumulus, altostratus | 3,600 to 5,600 m, 300 to 900 m thick | its own map of 256 km, small lumps drawn out along the wind up there, or a smooth sheet |
| Towering cumulus | up to 6,500 m above the base | crowd of towers, each with its own height |
| Cumulonimbus | to 12,600 m | leaning, bulging towers; above 8,200 m ice, anvil carried off by the high wind |
| Cirrus | 10,000 to 11,500 m | three slanting samples with fall streaks |
| Cirrostratus | 1,900 m above the cirrus | thin veil |

Height ranges follow the tropical levels of the WMO cloud atlas. The numbers for each weather are estimates (`FORM` in env.js).

## Light
- The Sun sets later for a high cloud: +1.2, 2.3, 3.4 degrees at 1.5, 5, 11 km (geometry), plus up to 0.8 degrees for the bending of light in the air. So for some minutes middle and high clouds burn while low ones are already violet.
- Shade is followed in five steps towards the Sun through all levels, so clouds shade each other. The shadow picture on sea and land includes the middle level.

## Wind
Each level drifts by itself. EST: weaker easterly in the middle; at 11 km westerlies in winter, easterlies in summer. Banks keep the direction they were born with while they can be seen, otherwise the whole sky would swing round with each shift of the wind.

## Measured, without a graphics card
- Whole picture against 0.25.1: partly cloudy +5 %, overcast +8 %, storm clouds far away +5 %, broken +2 %, evening +6 %.
- The cloud pass alone: +7 % partly, +9 % broken, +15 % evening, +25 % overcast, +40 % storm clouds far away. On the RX 6600 clouds took 1.1 of 9.2 ms (2.4 in rain), so 0.1 to 0.6 ms more is expected there. NOT measured.
- Restlessness from picture to picture, camera still: 0.16 against 0.14 of 255 (partly), turning 1.04 against 0.88; no jumps. At x30 0.245 against 0.239.
- Cloud in the sky against the setting: few .11 for .12, scattered .36 for .36, broken .68 for .64, by hand .1 to .9 within .08.
- Windows shader compiler: all pass. The two big cloud shaders take about 4 s each to build under emulation (about 1 s before), so the first start after the update can load a little longer.

## Savings that change nothing to be seen
Empty air between levels is crossed in one step; far low cloud (beyond 63 km) is not searched; the finest noise is not read deep inside; the broad waves are left out on the way to the Sun; the shade of one sample serves the next where little light gets out or beyond 25 km.

## Tools (`tests/clouds/`)
`node tests/clouds/pictures.js game out/x partly,cb,scattered:18.22:ac:245` pictures; `cover.js` share of sky; `flicker.js`; `cost.js` time of the cloud pass; `dump.js` shaders for the Windows compiler.
