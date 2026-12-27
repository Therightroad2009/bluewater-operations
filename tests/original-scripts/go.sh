#!/bin/bash
# go.sh dir prefix views... : one browser per view, 4 at a time
cd ~/w; d=$1;p=$2;shift 2
printf '%s\n' "$@" | W=${W:-1280} H=${H:-640} timeout ${TO:-108} xargs -P4 -I{} node t/h.js $d /tmp/o/$p {} 2>&1 | grep -v "warning.*WebGL" | cut -c1-900 | head -40
