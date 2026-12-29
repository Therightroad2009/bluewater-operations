# Music (0.7.0, 2026-12-28)

Twelve original pieces, 38:25 minutes in all. Written as scores in program code by Claude, played by recorded instruments, mixed by the same code. No person played or mixed them, and nobody with ears had judged them when they were added: only measurements were possible (see "Checked").

| No. | Piece | Length | Key | Beats a minute | Players | Loudness (LUFS) | Range (LU) | Peak (dB) |
|---|---|---|---|---|---|---|---|---|
| 1 | Open Waters | 3:15 | D major | 56 | piano, string section, warm and glowing pads, wine glasses | -20.0 | 8.2 | -5.1 |
| 2 | Horizon | 3:12 | F major | 78 | piano in three-four time, strings, solo violin, horn | -20.0 | 8.5 | -5.7 |
| 3 | Distant Lights | 2:59 | B minor | 60 | solo violin, celli, strings, bowed vibraphone, sparse piano | -20.0 | 7.0 | -6.7 |
| 4 | First Light | 2:56 | A major | 64 | grows from one held fifth: piano, flute, strings, horn | -20.0 | 11.4 | -5.8 |
| 5 | Grey Seas | 2:54 | C minor (Dorian) | 50 | celli, clarinet, horn, low strings, bowed vibraphone | -20.0 | 8.6 | -5.3 |
| 6 | Approaching Weather | 3:06 | E minor | 72 | five-four time: plucked celli, trembling strings, horn, soft timpani rolls | -20.0 | 14.0 | -4.6 |
| 7 | Endless Blue | 3:08 | E major (Lydian) | 46 | pads; vibraphone, piano, chimes and harp in cycles of different length that never line up again; celli | -20.0 | 9.1 | -5.3 |
| 8 | Last Sunlight | 3:05 | E flat major | 58 | piano, celli, warm strings, horn, solo violin | -20.0 | 10.0 | -5.1 |
| 9 | Far Shores | 3:53 | G major (Mixolydian) | 42 (dotted) | harp in six-eight, flute, oboe, horn, strings | -20.0 | 8.5 | -5.0 |
| 10 | Night Watch | 2:58 | F sharp minor | 46 | dark pads, single piano notes, bowed vibraphone, bassoon, celli | -20.0 | 9.3 | -5.7 |
| 11 | Beyond the Horizon | 3:32 | C major, rising to E flat major | 62 | the largest one: horn, solo violin, full strings, piano, timpani; rises by a minor third | -20.0 | 13.6 | -4.2 |
| 12 | Homeward | 3:27 | D major | 60 | piano, celli, strings, solo violin; the theme of the game in full | -20.0 | 8.1 | -5.6 |

**Theme of the game.** Seven tones, one for each colour of the sea: 3 2 5 1 7 6 3 of the scale (in D: F sharp, E, A, D, C sharp, B, F sharp). In full in Open Waters, Beyond the Horizon and Homeward.

**Reference tracks.** The two recordings Alcon supplied were measured for pace, loudness curve, width and balance of low and high tones only. Taken from them: slow growth, dark and wide sound, long quiet stretches. No melody, chord row, tempo or key was taken; the recordings are not in the repository.

## Parts of each piece

- **Open Waters**: intro 0:00, A 0:25, B 1:00, C 1:34, A2 2:08, coda 2:43
- **Horizon**: intro 0:00, A 0:18, B 0:55, C 1:32, D 2:09, coda 2:46
- **Distant Lights**: intro 0:00, A 0:16, B 0:48, C 1:20, A2 1:52, coda 2:24
- **First Light**: intro 0:00, A 0:22, B 0:52, C 1:22, D 1:52, coda 2:22
- **Grey Seas**: intro 0:00, A 0:19, B 0:58, C 1:36, coda 2:14
- **Approaching Weather**: intro 0:00, A 0:17, B 0:50, C 1:23, D 1:57, coda 2:30
- **Endless Blue**: one 0:00, two 0:42, three 1:23, four 2:05
- **Last Sunlight**: intro 0:00, A 0:16, B 0:50, C 1:23, D 1:56, coda 2:29
- **Far Shores**: intro 0:00, A 0:23, B 1:08, C 1:54, D 2:40, coda 3:26
- **Night Watch**: intro 0:00, A 0:21, B 1:03, C 1:44, coda 2:26
- **Beyond the Horizon**: intro 0:00, A 0:23, B 0:54, C 1:25, D 1:56, E 2:27, coda 2:58
- **Homeward**: intro 0:00, A 0:16, B 0:48, A2 1:20, C 1:52, D 2:24, coda 2:56

## Instruments and licences

| Recordings | Used for | Licence |
|---|---|---|
| Salamander Grand Piano V3, Alexander Holm | piano | CC BY 3.0: the name must be given in a sold game too |
| VSCO 2 Community Edition, Versilian Studios | strings, solo violin, horn, woodwinds, plucked celli, timpani, cymbal | CC0 |
| VCSL, Versilian Studios | harp, vibraphone, glasses, chimes, glockenspiel | CC0 |
| own calculation | soft pads, lowest tones, both halls | none needed |

The credit stands in `game/audio/music/CREDITS.txt`. Steam asks for a note when players hear content made with AI: this music belongs in that note.

## How it is made (`tools/music/`)

`bank.py` and `prep.py` read the recordings and tune them by measurement; `engine.py` is the hall, the pads and the voice leading; `score.py` the notation, seating and mixing; `pieces1.py` to `pieces3.py` the scores; `python3 run.py open_waters` records one piece in about half a minute; `ana.py` draws loudness and spectrum; `clash.py` looks for tones that rub. The recordings themselves are not in the repository (addresses: github.com/sgossner/VSCO-2-CE, github.com/sgossner/VCSL, github.com/sfzinstruments/SalamanderGrandPiano).

Notes for a musician or a studio: `docs/music/midi/` holds all notes, one track for each group of players, at the written tempo without its small fluctuations. Finished masters: FLAC, 48 kHz, 24 bit, in the project files under `music/masters-flac`. In the game: MP3, about 140 kbit/s, 38 MB together.

**Mixing.** Low tones below 60 Hz are weak on purpose, because engine and swell live there; above 6 kHz the music is soft because of spray and rain. No loudness squeezing: peaks stay near -5 dB.

## Player (`game/audio/music/music.js`)

- Two players take turns. A piece fades out during its last 6 seconds while the next one comes in. Files are read while they play; nothing is asked while a picture is drawn.
- Choice: chance, weighted by the hour (height of the sun), cloud, storm, distance to the islands, and coming home. Looked at only when a new piece is needed. Never the same piece twice in a row; the last six are remembered between sessions and become likely again step by step.
- Since 0.25.0 there is no player to be seen: the music chooses its pieces itself, and only its level stands in Settings, Sound (0 = no music). Kept between sessions (`cw-music`). "All sound" does not change the music; the key M silences both. The pause menu fades the music out and it goes on at the same place.
- Since 0.10.0 the level ends at 100 % and starts at 75 % (5 dB below 100 %). Level at 100 %: -28 LUFS. The game itself was measured beside the ship at -23.7 (sea state 1), -21.0 (sea state 4) and -17.1 (storm). The other sounds and their levels were not touched.

## Checked

Loudness and peak of every piece, sudden jumps (clicks), half-tone rubbing between players, start after the first click, crossfade, mute and return at the same place, next piece, settings after a reload, choice of pieces at noon, sunrise, sunset, twilight, night, under cloud, in a storm and on a voyage away and back.

## Still open

- Whether the pieces please: only listening can tell.
- There is no Pacific map yet; the choice of pieces does not depend on the map, except for the places of the islands (stage 7).
- Real players would sound livelier than recordings of single tones, above all in the solo violin and the horn.
