# Camera passing through the water surface (2026-12-27)

## What was wrong
Close to the ship the drawn sea contains water the ship moves (bow wave, stern wave, trough: hullwater.js, wake.js). That part exists only on the graphics card. The camera's own water height did not contain it. So behind the stern the eye could be below the drawn sea while the game still treated it as above water. The sea is drawn only from its upper side in that case, so it vanished, and the sky or black depth showed below a jagged edge, with the propellers in view.

## What changed
- `ocean.js`, `under.js`: around an eye closer than about 4.6 m to the surface, the ship-made part of the drawn sea fades out within 4 to 15 m of the eye (uniform `eyes`). The drawn sea and the counted sea are then the same. Visual only. Side effect: within a few metres of the lens the stern wave is lower than from further away.
- `under.js`, `cross()`: measures how fast eye and water really pass each other. Everything below follows from that number, so nothing happens when nothing is crossed.
- `look.js`: the waterline is a smooth moving curve instead of a line. The picture is bent along it so that each side keeps its own side. A thin clear film of water clings above it. After a passage a film of water slides over the glass and a few bubbles rise when going down.
- Speed (Alcon's wish): `fast()` in under.js. 0.4 m/s and less: weak and gradual, about two seconds. 25 m/s and more: about seven times as strong, over in about half a second. In between it changes smoothly.
- `lens.js`: drops left after coming up, fewer after a slow passage, gone within about 3 s.
- `sky.js`: no rain streaks in the part of the picture under water.
- `shipmat.js`: a hull part in the trough behind the stern no longer gets underwater light when it is seen from above.

## Not touched
Ship physics, waves, camera movement and speed, time compression, underwater environment. The physics test prints the same numbers.

## Approximations
Film, drops, bubbles and their durations are chosen by eye. The refraction is a bend of the finished picture, not a traced ray.

## Checks (test browser without a graphics card)
- Seen in rows of pictures: 0.4 to 20 m/s down and up, midday, late afternoon and dusk behind the stern at 25 to 27 kn, storm at sea state 7, rain with waves passing over a still camera.
- Physics test: same numbers. 88 shaders within 16 textures. 28 changed shaders pass the Windows compiler.
- Drawing time: above water 2,819 ms (before 2,815), half under water 2,895 ms (before 3,174, scatter included). A real graphics card has not been measured.

## Second round (2026-12-27, evening)

Wish: swirl less noticeable, a bit longer, fading out slowly; a short soft blur.

- The swirl and the blur have their own curves now (`CB` in `under.js`). Both start and end flat, so neither can be seen to stop. A new passage in the meantime carries on from where they are.
- Swirl: less than half as strong, larger and calmer folds; 2.3 s (fast) to 3.2 s (slow) long, before about 1 s after a fast passage.
- Blur: 0.6 s (slow) to 1.0 s (fast), stronger the faster the passage. 14 samples per pixel, only while it is visible.

## Calm water and a new wind speed

- In sunshine the hard white patches were the Sun itself in the smooth swell; in cloud shade the sharp sparkle was the reflected clouds (each switched off in turn to check).
- Below 11 kn of wind the Sun's image is broken up by a remainder of fine ripples and limited in brightness, and the reflected sky is averaged over a small range of directions. From 11 kn on nothing changes.
- Ripples, whitecaps and the sun path follow a new wind speed with a time constant of 8 s instead of at once.
