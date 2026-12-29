# Loading screen, pause menu, settings and keys (0.25.0, 2026-12-28)

| File in `game/ui/` | What it does |
|---|---|
| `loading.js`, `loading.jpg` | loading screen: picture of the PES from the game, bar, per cent |
| `pause.js`, `pause.css` | menu on Esc: Resume, Settings, Exit; pages Video, Sound, Controls |
| `settings.js` | every setting, its default and what it changes; saved in `cw-settings`, only what differs from the default |
| `keys.js` | every action with its keys; saved in `cw-keys` |

## Loading screen

The bar follows real work: files, then every shader built one by one, then the first pictures. So the first seconds of the game no longer stop for shaders. To change the picture, replace `loading.jpg` (1920 x 1080). `SCENARIO.load=false` skips the screen, the tests use that.

## Pause menu

Time stops, music fades out, the picture blurs in about half a second and is then drawn once a second only. Resume goes on at 1x. A pause made before with P stays a pause. On the page Video the blur goes away for a moment after each change; on the page Sound sea and music can be heard. In a browser, Exit shows a closing page, because a page may not close itself.

## Video

- Quality: Low, Medium, High, Ultra. Ultra is the default and is exactly the picture from before this version. A mixture is shown as such.
- The levels change: anti-aliasing, shadows, reflections, clouds, fog and light shafts, trees, motion blur. Glow and drops only by hand.
- Resolution is that of the 3D picture; the interface stays sharp. Frame limit, field of view of the ship camera and of the bridge.
- Only in the Windows program (`desktop/main.js`, `window.json`): borderless (default), full screen, window with its size, V-sync. Electron has no exclusive full screen; "Full screen" is the borderless window that also stays in front while it is used. V-sync needs a restart.

## Sound

All levels, music, output device, loudspeakers (stereo, mono, 5.1, 7.1; surround only if the device has the channels), night mode, silence in the background. The sounds are calculated in stereo; for 5.1 and 7.1 they are spread over the loudspeakers. That was calculated, not heard on a real set. Names of devices are given only in the Windows program; a microphone is never opened.

## Controls

Two keys or mouse buttons for each action. The game asks `KEYS.is(event, action)`, never for a letter. A key can be used twice only where the two actions are never possible at the same time (for example rudder and walking); otherwise the old action loses it and the page says so. Esc cannot be given away.

## Check

`node tests/menu.js`: 40 checks with real key presses and clicks, about 80 seconds.
