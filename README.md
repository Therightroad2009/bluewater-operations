# Sea of Seven Colors

Browser naval simulator around San Andres and Providencia, with the PES frigate. "Sea of Seven Colors" is the working title since 2026-12-27. The baseline still shows the older title "Caribbean Watch".

## Folders

- `game/`: everything the player receives. Open `game/index.html` in a browser to play. It works without internet: three.js r149 is in the folder (`three.min.js`, unchanged from the npm package, sha256 8a5f7249903b54d30f79f708699d2fed2d6a1d0741a4cd41377d1f01bb5a2271).
- `tests/original-scripts/`: the developer test scripts, as they were used so far. They contain paths of the old test machine and will become one test set in stage 3.
- `docs/`: baseline checksums, benchmark results and notes.

## Baseline

The branch `baseline-2026-12-27` is a fixed copy, never changed. Its `game` folder is game version 1798395734-8d98, 53 files, byte for byte as played on that day.
`docs/baseline-SHA256SUMS.txt` lists the checksum of every file.

## Plan

1. Repository and baseline (this step)
2. Own copy of three.js
3. Fixed test set
4. Windows trial with Electron
5. Folders
6. Ship description
7. Map description
8. Settings, saved games, graphics driver restart
9. Installer and Steam

Each stage starts only after the one before it is approved. The picture, the physics and the frame rate must not get worse.
