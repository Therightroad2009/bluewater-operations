# Levels by place (0.27.0, 2026-12-29)

Alcon's wishes: bridge 25 % lower, outside 50 % higher with 25 % less hiss, under water unchanged.

- `g.pre`, after the compressor: 1.5 outside, .75 in the closed bridge, 1 under water, gliding between them. Measured at Flank: outside +3.4 LUFS, bridge -2.5.
- `g.thin`: high shelf at 900 Hz for all water that sounds without a pause (open sea, hull water). Its hiss is 25 % lower than in 0.26.0 even after the raise. Single blows, bursts and falls of water do not pass it, so the spray stays sharp and rose with everything else.
- Falls of water start as bright as before and then grow duller, so they do not end as a hiss.
- At slow speed the whole mix has 1 to 3 dB less at 1,200 to 12,000 Hz. At Flank 4,000 to 12,000 Hz is about 3 dB lower, but 1,200 to 4,000 Hz about 2 dB higher, because the spray itself is louder. In a storm rain and wind are louder too.
- Nobody listened during this work.

# Balance after listening (0.24.2, 2026-12-28)

Alcon's wishes: on the bridge outside sounds a little louder and the engine half as loud; outside less hiss with more echo; the engine should answer an order sooner.

- **Engine and orders:** the sound goes three quarters of the way to the engine speed of the ordered bell within about two seconds and the rest with the real shafts (`fo`, `lo` in audio.js). Only the sound does this, the ship's physics are unchanged.
- **Outside:** loops of open sea and hull water at 70 %; they and the thrown water share a stronger echo (`g.along`, `g.echo`). Between waves near the bow at Flank 3 to 4 dB lower than 0.23.1 at 1,000 to 4,000 Hz.
- **Bridge:** wall lets 20 % more through (`air` .72, `dull` 270 Hz); engine through walls and floor halved.

# Sharper, without hiss (0.23.1, 2026-12-28)

After 0.23.0 Alcon found all sounds too deep, above all the bow spray, still heard a hiss outside (recording at Ahead Flank, near the bow), and heard nothing but music inside the bridge.

- **The hiss** was steady noise: water along the hull, falling spray and the open sea ran all the time, also between two waves. Now every part of the hull is heard when a wave meets it (`gushOf` in water.js) and the sea rolls (`roll` in audio.js). In the quiet moments near the bow at Flank: 1,000 to 2,000 Hz from -41 to -49 dB, 2,000 to 4,000 Hz from -44 to -56 dB.
- **Bow spray:** the bright sounds of 0.22.2 are back, about a third shorter, with a few early echoes left and right and a tail of about half a second. Loud moments at 4,000 to 8,000 Hz are 6 dB stronger than in the recording.
- **Bass:** the engine outside is about 4 dB quieter with a weaker lowest note; 125 to 250 Hz fell by 6 dB.
- **Bridge:** calm -45 dBA, Flank -44, storm with rain -41 (0.23.0: -55, -54, -48).

# Sound overhaul (0.23.0, 2026-12-28)

Alcon sent four recordings: interference in "Sea and hull water" that grows with speed, a turbulent engine, engine and storm far too loud inside the bridge. Asked for as well: spray on the windows much quieter,
better thunder, rain that changes with its strength, smooth sound when the camera moves, softer rainfall in the picture. All sounds are calculated. **Nobody listened before it went out; everything below is measured.**

## What was wrong

- **Sea and hull water:** as loud at 4,000 Hz as at 60 Hz, like radio static. Taken apart at Ahead Flank, nearly all of the static came from the falls of the bow: white noise of 3 to 5 seconds, again every two seconds. The loops of the hull also changed their strength 5 to 15 times a second.
- **Engine:** every firing strayed by chance from its moment (0.11.1). That removed the hum but let the body of the sound swing by 43 % between 5 and 20 times a second. A fast 20-cylinder engine fires 172 times a second; nobody hears that as single beats, so the turbulence was not realistic. Alcon was right.
- **Bridge:** only sea and hull water were damped inside. Engine, propellers, wind, rain and thunder came in at full strength.
- **Beside the hull:** a box for "below deck" was wider than the hull at bow and stern, so a camera close to the ship could suddenly hear the sea as from inside. Removed.

## What it is now

- `audio/water/material.js`, `water.js`: water noise falls off towards high notes, changes over a second or more, bubbles are softer; left and right differ. Weak falls of the bow are quiet, only hard ones bright. Fewer small blows at speed, because the bow wave covers them.
- `audio/engine.js` (new): tones at the orders of a 20-cylinder four-stroke engine, each with even strength and a slightly wandering pitch, under soft exhaust noise. Strengths of the orders are estimates; no measurement of this engine is public.
- `audio/weather.js` (new): rain on the sea in three strengths, on the deck in two, water running off after a shower; thunder from a drawn lightning channel for three ranges of distance (after A. A. Few 1969, H. S. Ribner and D. Roy 1982); the sounds inside the bridge.
- A visible bolt stands 2.4 to 7.7 km away, and its thunder comes with that delay. A flash inside a cloud can be 2.6 to 13.6 km away.
- **The bridge:** everything outside goes through one wall (`shell` in audio.js, values in `content/vessels/pes/sound.js`). Inside: air conditioning, soft tapping and patter on the roof, a hum of the wind, a faint whistle in a storm, deep thuds when the hull strikes a swell. Spray on the windows about 14 dB quieter and duller.
- **Camera:** loudness, colour and direction glide over about a third of a second; crossing the middle of the ship no longer makes the sound jump to the other side; wind, sea and rain turn with the view.
- **Rainfall in the picture** (`atmosphere/sky.js`, `render/lens.js`): streaks are wider with soft edges, longer and about half as opaque; splashes on the sea and drops on the camera glass are fainter, with soft rims.
- Making sounds no longer draws from `Math.random`, so it can never change the sea. That gave the physics test other waves once: the old game with only this one change gives the same new numbers, digit for digit, so the reference was renewed.

## Measured (Ahead Flank from beside the ship unless noted; before, now)

| | before | now |
|---|---|---|
| Sea and hull water, 500 Hz band | -44 dB | -46 dB |
| the same, 4,000 Hz band | -48 dB | -58 dB |
| Engine loop, body 50 to 130 Hz, change 5 to 20 times a second | 43 % | 21 % |
| Bridge, Ahead Flank | -40 dBA | -54 dBA |
| Bridge, thunderstorm | -35 dBA | -48 dBA |
| Bridge, calm, 10 kts | -46 dBA | -55 dBA |

The firing note of the engine stands 11 to 13 dB above its surroundings, as a band a few Hz wide. Making all sounds takes 4.8 s of work instead of 3.2 and about 85 MB of memory instead of 45.

# Sound of the propellers (0.8.1, 2026-12-28)

Alcon reported an interference-like sound that grew with speed (screen recording, Ahead Flank, camera under water).

- Measured in the recording: above 1.2 kHz the hiss under water rose and fell by 40 % at 18.5 times a second. That is the rate at which the propeller blades pass (221 turns a minute, five blades). The same scene recorded from the game: 34 to 36 % at 18.6.
- Cause: bright cavitation crackle, strongly pulsed by the blade beat. It starts with cavitation, so it grew with the engine order.
- Change in `audio/audio.js`: pulsing of crackle, rush and throb under water much shallower, crackle behind a low-pass filter at 900 to 1,400 Hz. The same pulsing above the water made shallower too.
- Result at Ahead Flank under water, 33 m from the ship: flutter 9 % at 3 to 11 kHz, that band 12 to 15 dB quieter, below 1.2 kHz the same level. At Ahead Standard flutter 21 to 26 % before, 6 to 8 % now. Ahead 1/3 and above the water: levels the same.
- The uneven beat of the diesel engines above the water was corrected in 0.9.0, see below.

Measuring again: `node tools/audio/rec.js game out/ 6,28,3.88,1e6,-6,40` (order, knots, shaft turns a second, thrust, height, metres to starboard), then `python3 tools/audio/flutter.py out/<name>.wav 1-8.8`. These are measurements; nobody listened to the result before it went out.

# Sound of the engines outside (0.9.0, 2026-12-28)

Alcon confirmed the correction under water and reported a similar effect in the exterior view (recording at Ahead Flank).

- Measured: below 120 Hz the engine note rose and fell 8.4, 16.9 and 25.2 times a second (half turns of the engine), 19 % together in the recording, 25 % in the same scene without music. It grew with speed: 12, 15, 22, 25 % at Ahead 1/3, Standard, Full, Flank. The note itself stood 22 dB above its surroundings at 85 Hz, like an electric hum.
- Cause: the made cylinders differed as much at 1,000 turns a minute as at idle.
- Change: unevenness falls from idle to full speed (`v` in `engine`, sounds.js); at speed less of the clean note and the metal rattle, more broad roar; shallower blade beat (audio.js).
- Result: at Full and Flank no beat above the noise any more, note 14 dB above its surroundings instead of 22. The whole sound is 1 to 2 dB quieter at Standard and faster. Under water at Flank nothing new stands out.

`tools/audio/beat.py` prints the beat, `SOLO=engine` before `rec.js` records one group alone.

## No steady hum any more (0.11.1, 2026-12-28)

Alcon still heard the interference outside after 0.9.0 (screen recording, Ahead Flank). Measured in the recording: steady narrow lines at 82.8, 249 and 332.5 Hz, up to 17 dB above their surroundings.
They are the firing rate of the engine and its overtones. Every firing came at its exact moment, so the rumble held a clean note, much like electric mains hum. 0.9.0 had only removed the slow beating.

- Every firing now strays a little from its exact moment (`loose` in audio/sounds.js), so the energy stays in the same range but forms a broad rumble without a note.
- The generator uses the medium engine loop instead of the idle loop played fast, the electric tones in the ship's hum are weaker, and the turbocharger is a soft breath instead of a whistle.
- Measured again at stop and all five orders ahead, beside the ship, aft and on deck: see the numbers with `tools/audio/hull.js` scenes idle, third, twothirds, standard, full, flank, deck, aft.

## Rain and thunder (0.11.1)

- The rain sound follows its strength in level and in character: a drizzle is thin and dull, steady rain a soft hiss, and only from about 35 % a deeper rush of a downpour joins in.
- It changes slowly (about 2.5 s) and unevenly, as showers do. Thunder is about 5 dB softer.

## Levels (0.10.0, 2026-12-28)

Since 0.25.0 the levels stand in Settings, Sound, and no longer in the developer menu. See `docs/menu.md`, also for loudspeakers, surround and night mode.

- `ui/level.js` makes one line: name, box for the exact per cent, slider. It knows nothing about sound and can be put into the later settings menu as it is.
- The scale ends at 100 % (before: 150 %). 100 % is as loud as 100 % was before. Defaults: every level 100 %, music 75 % (before 0.11.1 All sound was 75 %).
- Since 0.11.1, 100 % means what Alcon had chosen by ear: All sound 75, Engine 85, Sea and hull water 85 and Wind 50 of the former scale (last numbers of `CATS` and `ALL` in audio/audio.js).
- Loudness goes with the square of the value: 75 % is 5 dB below 100 %.
- Levels saved before 0.11.1 are not taken over; the game starts once with the new defaults. The mute state and the music switch are kept.

## 0.28.0 (2026-12-29)

- Bow spray and water at the hull are 50 % (6 dB) lower at up to about 10 kn in seas up to state 3. The cut fades out until 18 kn or 3.25 m waves. Measured, ship in the water alone: slow in a calm sea 6.1 dB lower, stopped in sea state 4 4.1 dB lower, Flank unchanged. Under water nothing changed.
- The engine answers an order over about 4.5 seconds: speed and load each pass two delays in a row, so the change starts softly.
