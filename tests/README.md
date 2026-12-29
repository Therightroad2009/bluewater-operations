# The fixed set of tests

These tests compare the game with a stored reference. Run them after every change, before the change goes into the game.

```
node tests/run.js                                   everything except speed, about 7 minutes
node tests/run.js physics                           one part only
node tests/run.js pictures --only storm,sunset      only some scenes
node tests/run.js speed --against <other copy>      drawing time of two copies, on the same computer
node tests/run.js pictures --accept                 store the new pictures as the reference
```

They need Node.js and Playwright (`npm install playwright`, then `npx playwright install chromium`). A graphics card is not needed.

| Part | What it checks | It fails when |
|---|---|---|
| `physics` | six runs of the ship at sea states 4 to 7 and time x1 to x30: position, speed, heel, height of the sea, water on deck, spray | any digit differs |
| `shaders` | every graphics program of the game is built | there is an error, or one uses more than 16 textures |
| `offline` | the game starts while all other internet addresses are blocked | it asks for one, or reports an error |
| `pictures` | eleven fixed scenes, drawn with the same clock and the same random numbers each time | a picture differs more than `limits.json` allows |
| `speed` | time to draw one picture at full speed ahead | the game is more than 10 % slower than the other copy |

- When a picture test fails, look at the picture and at the `-difference.png` beside it in `tests/result/` (white is where it changed). If the change is wanted, store it with `--accept` and say so in the commit.
- Never use `--accept` only to make a test pass.
- The scenes are in `scenes.js`. `limits.json`: `mean` average difference (0 to 255), `big` share of clearly changed pixels in percent, `block` average difference of the worst square of 30 x 30 pixels.
- `speed` runs without a graphics card. It shows whether a change costs much more work, not the frame rate on a real computer. For that, use the benchmark in the game.
- What these tests do not check: the real Windows shader compiler, the sound, the controls and the menus, and movement from one picture to the next (flicker).

`node tests/menu.js` checks the loading screen, pause menu, settings and keys with real key presses and clicks (about 80 seconds). It is not part of `run.js`.

`node tests/reference.js` checks the right click on the ship, in the 3D picture and on the chart, and the window Unit Reference: every part lights up under the mouse and has a text (about 25 seconds). `SHOT=<file>.png` also stores a picture of the window.

`original-scripts/` holds the older scripts from before this set, kept as they were.

Checked on 2026-12-27: the eleven pictures repeat exactly, pixel for pixel, on the same computer. Another computer or browser version can differ a little; then store new pictures from an unchanged game first. Four faults were put into a copy on purpose and all four were found: gravity 9.80 instead of 9.81, sea reflection 7 % weaker, a spelling error in the sea shader, three.js loaded from the internet.

`node tests/turning.js` prints turning circles, heel and changes of course for a row of speeds (docs/turning-circle.md).
