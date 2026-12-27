#!/bin/bash
# bg.sh dir prefix views... : same as go.sh, but in the background; log in /tmp/o/prefix.log
cd ~/w; d=$1;p=$2;shift 2
printf '%s\n' "$@" | W=${W:-1280} H=${H:-640} TO= setsid nohup xargs -P${P:-3} -I{} node t/h.js $d /tmp/o/$p {} > /tmp/o/$p.log 2>&1 &
