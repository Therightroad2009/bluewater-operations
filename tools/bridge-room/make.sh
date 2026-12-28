#!/bin/bash
# make.sh ship.json workdir [rays]: builds the inside of the wheelhouse and writes game/content/vessels/pes/bridge.js. ship.json comes from tools/ship-model/build.js
# Needs node, g++, python3 with numpy, pillow and xatlas; THREE_JS = path of three.cjs (r149). Takes about 10 minutes on four cores, nearly all of it for the light
set -e;J=$(realpath "$1");mkdir -p "$2";W=$(realpath "$2");cd "$(dirname "$0")"
node build.js "$J" "$W";python3 assemble.py "$W" 2048 68;g++ -O3 -march=native -pthread bake.cpp -o "$W/bake";(cd "$W"&&./bake 2048 "${3:-48}" 2);python3 pack.py "$W" 2048;node pack.js "$W" ../../game/content/vessels/pes/bridge.js
