#!/bin/bash
# make.sh old-model.js workdir [rays]: builds the ship and writes model.js and shipmap.js in game/content/vessels/pes. rays 0: keep the surface map, only new points
# Needs node, g++, python3 with numpy, pillow and xatlas; THREE_JS = path of three.cjs (r149). old-model.js: the first model, source of the measured lines
set -e;cd "$(dirname "$0")";W=$2;Q=${3:-40};mkdir -p "$W"
node build.js "$1" "$W/ship.json";python3 assemble.py "$W/ship.json" "$W" 41;g++ -O3 -march=native -pthread bake.cpp -o "$W/bake"
(cd "$W"&&./bake 4096 "$Q");[ "$Q" = 0 ]||python3 map.py "$W" ../../game/content/vessels/pes/shipmap.js
node --max-old-space-size=6000 pack.js "$W" ../../game/content/vessels/pes/model.js "$1"
