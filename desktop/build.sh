#!/bin/bash
# Builds the Windows program: bash desktop/build.sh <output folder>   (needs bash, curl, node, and unzip or 7z; the zip file is made when zip is there)
# Takes the official Electron build, checks its checksum, adds the unchanged game files and the shell.
set -e
cd "$(dirname "$0")/.."; OUT=$(mkdir -p "${1:?output folder}" && cd "$1" && pwd)
V=$(node -p "require('./desktop/package.json').engine.electron"); SUM=995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3
NAME="Sea of Seven Colors"; Z=$OUT/electron-v$V-win32-x64.zip; D=$OUT/$NAME
[ -f "$Z" ] || curl -fsSL -o "$Z" "https://github.com/electron/electron/releases/download/v$V/electron-v$V-win32-x64.zip"
echo "$SUM  $Z" | sha256sum -c --quiet
rm -rf "$D"; mkdir "$D"; if command -v unzip >/dev/null; then unzip -q "$Z" -d "$D"; else 7z x -y -bso0 -bsp0 "-o$D" "$Z"; fi
mv "$D/electron.exe" "$D/$NAME.exe"; mv "$D/LICENSE" "$D/LICENSE.electron.txt"; rm -f "$D/resources/default_app.asar"
find "$D/locales" -type f ! -name 'en-US.pak' ! -name 'es*.pak' -delete # texts of the browser engine itself in other languages, never shown
mkdir "$D/resources/app"; cp desktop/main.js desktop/preload.js desktop/package.json "$D/resources/app/"; cp -r game "$D/resources/app/game"
cp desktop/READ-ME-FIRST.txt "$D/"
diff -r game "$D/resources/app/game"
rm -f "$OUT/sea-of-seven-colors-windows.zip"; if command -v zip >/dev/null; then (cd "$OUT" && zip -qr9 sea-of-seven-colors-windows.zip "$NAME"); fi
du -sh "$OUT"/*
